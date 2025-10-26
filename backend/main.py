
from __future__ import annotations

import random
import json
import re
from dataclasses import asdict, dataclass
from typing import Dict, List, Literal, Optional, Set, TypedDict

from fastapi import FastAPI, HTTPException
from fastapi.concurrency import run_in_threadpool
from fastapi.middleware.cors import CORSMiddleware
from langchain_ollama import ChatOllama
from langgraph.graph import END, START, StateGraph
from pydantic import BaseModel, Field, validator


@dataclass
class Product:
    """Represents a snack product option."""

    id: str
    name: str
    price: float
    mystique: Optional[str] = None


class SnackBoxInput(BaseModel):
    """Input payload for the snack box simulation."""

    budget: float = Field(gt=0, description="Total budget for snack selection")
    mode: Literal["comical", "spotic", "artistic", "haunted"]
    products: List[Dict[str, object]]

    @validator("products")
    def validate_products(cls, products: List[Dict[str, object]]) -> List[Dict[str, object]]:
        if len(products) < 2:
            raise ValueError("Provide at least two products to compare.")
        for entry in products:
            if not {"id", "name", "price"}.issubset(entry):
                raise ValueError("Each product must include id, name, and price fields.")
            try:
                price = float(entry["price"])
            except (TypeError, ValueError) as exc:  
                raise ValueError("Product price must be numeric") from exc
            if price <= 0:
                raise ValueError("Product price must be greater than zero.")
            mystique = entry.get("mystique")
            if mystique is not None and not isinstance(mystique, str):
                raise ValueError("Mystique descriptors must be text if provided.")
        return products


class SnackRound(TypedDict, total=False):
    """Recorded information for each round of the simulation."""

    question: str
    compared_ids: List[str]
    chosen_id: str
    caption: str
    descriptions: Dict[str, str]


class SnackState(TypedDict, total=False):
    """State tracked by the LangGraph workflow."""

    budget: float
    remaining_budget: float
    mode: str
    products: List[Product]
    used_product_ids: Set[str]
    basket: List[Product]
    history: List[SnackRound]
    rounds_completed: int
    max_rounds: int
    done: bool
    summary: Optional[str]


llm = ChatOllama(model="gemma3:270m")

QUESTION_PROMPT = (
    "You are a {mode_desc} narrator guiding a Halloween-ready snack showdown.\n"
    "Refer to the contenders only as Mystery A and Mystery B.\n"
    "Respond with JSON containing caption, mystery_a, mystery_b, question.\n"
    "- caption: one vivid headline (<90 chars).\n"
    "- mystery_a / mystery_b: single-sentence teasers (<120 chars) using the supplied traits.\n"
    "- question: an enticing single sentence (<160 chars) inviting the choice.\n"
    "Avoid using product names, brands, numbers, prices, or separators like '|' or bullets."
    " Keep the tone in character and playful so the shopper must guess the snack.\n"
    "Traits for Mystery A: {traits_a}\n"
    "Traits for Mystery B: {traits_b}"
)

SUMMARY_PROMPT = (
    "Write a creative summary of this snack box containing: {names}. Use the {mode} tone."
)


def _convert_products(raw_products: List[Dict[str, object]]) -> List[Product]:
    """Convert dictionaries to :class:`Product` instances."""

    return [
        Product(
            id=str(item["id"]),
            name=str(item["name"]),
            price=float(item["price"]),
            mystique=str(item.get("mystique")) if item.get("mystique") is not None else None,
        )
        for item in raw_products
    ]


MODE_DESCRIPTIONS: Dict[str, str] = {
    "comical": "witty comedian tossing punchlines",
    "spotic": "high-energy sportscaster calling the play",
    "artistic": "poetic artist painting vivid contrasts",
    "haunted": "spooky Halloween storyteller weaving eerie charm",
}


MODE_FALLBACK_COPY: Dict[str, Dict[str, str]] = {
    "comical": {
        "caption": "Laugh-track showdown: {a} vs {b}",
        "question": "Which punchline lands harder—Mystery A juggling {a} or Mystery B plotting {b}?",
        "description": "Mystery {label} pratfalls through {trait} hijinks before the reveal.",
    },
    "spotic": {
        "caption": "Highlight reel: {a} vs {b}",
        "question": "Who claims the snack trophy—Mystery A bursting with {a} or Mystery B powering {b}?",
        "description": "Mystery {label} charges in with {trait} hustle and crowd-roaring flair.",
    },
    "artistic": {
        "caption": "Studio duel: {a} and {b} trade hues",
        "question": "Which muse paints your cravings—Mystery A awash in {a} or Mystery B sketching {b}?",
        "description": "Mystery {label} drifts through {trait} brushstrokes in a gallery hush.",
    },
    "haunted": {
        "caption": "Moonlit mischief: {a} shadows {b}",
        "question": "Which haunting nibble do you dare—Mystery A swirling with {a} or Mystery B humming {b}?",
        "description": "Mystery {label} glides through {trait} fog and leaves a candlelit chill.",
    },
}


def _clean_response_text(value: str, limit: int) -> str:
    """Normalise spacing, strip separators, and enforce a soft length limit."""

    cleaned = re.sub(r"[|]+", " ", value)
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    if not cleaned:
        return ""
    if len(cleaned) > limit:
        cleaned = cleaned[: limit - 1].rstrip()
        if cleaned and cleaned[-1] not in {".", "!", "?"}:
            cleaned = f"{cleaned}…"
    return cleaned


def _shorten_trait(trait: str) -> str:
    """Condense a descriptor into a short, evocative phrase."""

    cleaned = re.sub(r"[^a-zA-Z0-9 '\-]", " ", trait).strip()
    if not cleaned:
        return "secret flavours"
    words = cleaned.split()
    if len(words) > 8:
        words = words[:8]
    return " ".join(words).lower()


def _fallback_description(mode: str, trait: str, label: str) -> str:
    """Return a concise narrative teaser for a mystery option."""

    snippets = MODE_FALLBACK_COPY.get(mode, MODE_FALLBACK_COPY["comical"])
    return snippets["description"].format(label=label, trait=_shorten_trait(trait))


def _summarise_traits(product: Product) -> str:
    """Return a descriptor string ensuring product names are hidden."""

    if product.mystique:
        return product.mystique
    
    cleaned_name = re.sub(r"[^a-zA-Z0-9 ]", " ", product.name).strip()
    fallback_terms = [term for term in cleaned_name.split() if len(term) > 2]
    generic = fallback_terms[-1] if fallback_terms else "snack"
    return f"a {generic.lower()} treat with a surprise twist"


def _parse_question_payload(raw_text: str) -> Optional[Dict[str, str]]:
    """Attempt to parse the LLM response into the expected structure."""

    if not raw_text:
        return None
    text = raw_text.strip()
    json_match = re.search(r"\{.*\}", text, re.DOTALL)
    candidate = json_match.group(0) if json_match else text
    try:
        payload = json.loads(candidate)
    except json.JSONDecodeError:
        return None
    if not isinstance(payload, dict):
        return None
    required_keys = {"caption", "mystery_a", "mystery_b", "question"}
    if not required_keys.issubset(payload):
        return None
    return {key: str(payload[key]).strip() for key in required_keys}


def _fallback_caption(mode: str, trait_a: str, trait_b: str) -> str:
    """Return a short, energetic caption when the LLM response is unavailable."""

    snippets = MODE_FALLBACK_COPY.get(mode, MODE_FALLBACK_COPY["comical"])
    return snippets["caption"].format(a=_shorten_trait(trait_a), b=_shorten_trait(trait_b))


def _fallback_question(mode: str, trait_a: str, trait_b: str) -> str:
    """Return a playful comparison prompt when structured LLM output is missing."""

    snippets = MODE_FALLBACK_COPY.get(mode, MODE_FALLBACK_COPY["comical"])
    question = snippets["question"].format(
        a=_shorten_trait(trait_a),
        b=_shorten_trait(trait_b),
    )
    return question if question.endswith("?") else f"{question}?"


def _generate_question(mode: str, product_a: Product, product_b: Product) -> Dict[str, object]:
    """Create a themed comparison bundle using the LLM."""

    trait_a = _summarise_traits(product_a)
    trait_b = _summarise_traits(product_b)
    prompt = QUESTION_PROMPT.format(
        mode_desc=MODE_DESCRIPTIONS.get(mode, mode),
        traits_a=trait_a,
        traits_b=trait_b,
    )
    response = llm.invoke(prompt)
    content = getattr(response, "content", None)
    text = (content or str(response)).strip()
    parsed = _parse_question_payload(text)

    if parsed is None:
        
        parsed = {
            "caption": _fallback_caption(mode, trait_a, trait_b),
            "mystery_a": _fallback_description(mode, trait_a, "A"),
            "mystery_b": _fallback_description(mode, trait_b, "B"),
            "question": _fallback_question(mode, trait_a, trait_b),
        }

    caption = _clean_response_text(parsed["caption"], 120)
    mystery_a = _clean_response_text(parsed["mystery_a"], 160)
    mystery_b = _clean_response_text(parsed["mystery_b"], 160)
    question = _clean_response_text(parsed["question"], 200)
    if question and not question.endswith("?"):
        question = f"{question}?"

    return {
        "caption": caption,
        "question": question,
        "descriptions": {
            product_a.id: mystery_a,
            product_b.id: mystery_b,
        },
    }


def _generate_summary(mode: str, products: List[Product]) -> str:
    """Create a themed summary for the final basket."""

    if not products:
        return "No snacks were selected, leaving the box mysteriously empty."
    names = ", ".join(product.name for product in products)
    prompt = SUMMARY_PROMPT.format(mode=mode, names=names)
    response = llm.invoke(prompt)
    content = getattr(response, "content", None)
    return (content or str(response)).strip()


def _pick_pair(state: SnackState) -> Optional[List[Product]]:
    """Select a random pair of unused products that fit the remaining budget."""

    remaining_budget = state["remaining_budget"]
    used_ids = state["used_product_ids"]
    candidates = [
        product
        for product in state["products"]
        if product.id not in used_ids and product.price <= remaining_budget
    ]
    if len(candidates) < 2:
        return None
    return random.sample(candidates, 2)


def run_round(state: SnackState) -> SnackState:
    """Execute a single round: compare two snacks and pick a winner."""

    pair = _pick_pair(state)
    if pair is None:
        state["done"] = True
        return state

    product_a, product_b = pair
    question_bundle = _generate_question(state["mode"], product_a, product_b)
    chosen = random.choice(pair)

    state["used_product_ids"].update({product_a.id, product_b.id})
    state["basket"].append(chosen)
    state["remaining_budget"] -= chosen.price
    state["rounds_completed"] += 1
    round_log: SnackRound = {
        "question": str(question_bundle.get("question", "")),
        "compared_ids": [product_a.id, product_b.id],
        "chosen_id": chosen.id,
        "caption": str(question_bundle.get("caption", "")),
        "descriptions": question_bundle.get("descriptions", {}),
    }
    state.setdefault("history", []).append(round_log)

    if state["rounds_completed"] >= state["max_rounds"]:
        state["done"] = True
    return state


def should_continue(state: SnackState) -> str:
    """Determine whether the workflow should continue another round."""

    if state.get("done"):
        return "finish"
    return "continue"


def finalize(state: SnackState) -> SnackState:
    """Generate the final summary once the simulation is complete."""

    state["summary"] = _generate_summary(state["mode"], state["basket"])
    return state


graph_builder = StateGraph(SnackState)
graph_builder.add_node("run_round", run_round)
graph_builder.add_node("finalize", finalize)


def start_decision(state: SnackState) -> str:
    if state.get("done") or state["rounds_completed"] >= state["max_rounds"]:
        return "finalize"
    return "run_round"


graph_builder.add_conditional_edges(
    START,
    start_decision,
    {"run_round": "run_round", "finalize": "finalize"},
)

graph_builder.add_conditional_edges(
    "run_round",
    should_continue,
    {"continue": "run_round", "finish": "finalize"},
)

graph_builder.add_edge("finalize", END)
workflow = graph_builder.compile()


app = FastAPI(title="Snack Mystery Box")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _initialize_state(payload: SnackBoxInput) -> SnackState:
    products = _convert_products(payload.products)
    return SnackState(
        budget=payload.budget,
        remaining_budget=payload.budget,
        mode=payload.mode,
        products=products,
        used_product_ids=set(),
        basket=[],
        history=[],
        rounds_completed=0,
        max_rounds=5,
        done=False,
        summary=None,
    )


def _execute_workflow(payload: SnackBoxInput) -> Dict[str, object]:
    state = _initialize_state(payload)
    result_state = workflow.invoke(state)
    return {
        "summary": result_state["summary"],
        "selected_products": [asdict(product) for product in result_state["basket"]],
        "remaining_budget": result_state["remaining_budget"],
        "rounds_completed": result_state["rounds_completed"],
        "questions": result_state.get("history", []),
    }


@app.post("/run-snack-box", tags=["mystery-box"])
async def run_snack_box(payload: SnackBoxInput) -> Dict[str, object]:
    """Run the snack box simulation and return the themed summary."""

    try:
        return await run_in_threadpool(_execute_workflow, payload)
    except ValueError as exc:  
        raise HTTPException(status_code=400, detail=str(exc)) from exc


__all__ = ["app"]
