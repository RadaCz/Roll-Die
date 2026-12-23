"""Condition reference facts from the pinned SRD appendix + engine riders.

Mechanical hooks stay in ``conditions.py`` (`SRD_CONDITION_RULES`). This module
is the read-only pin gate — no second condition vocabulary. Explicit engine
riders are allowed alongside appendix conditions (for example Faerie Fire's
outlined-target state is not an SRD appendix condition).
"""

from __future__ import annotations

from functools import lru_cache

from .srd_catalog import ENGINE_CONDITION_IDS, srd_condition_definition, srd_condition_ids


def pin_condition_ids() -> frozenset[str]:
    return srd_condition_ids()


def engine_rider_condition_ids() -> frozenset[str]:
    return ENGINE_CONDITION_IDS


def all_allowed_condition_ids() -> frozenset[str]:
    return pin_condition_ids() | engine_rider_condition_ids()


def condition_desc_from_pin(condition_id: str) -> str | None:
    return srd_condition_definition(condition_id)


@lru_cache(maxsize=1)
def srd_condition_rules_registry_keys() -> frozenset[str]:
    """Return condition-rule keys backed by the pin or explicit engine riders."""
    from .conditions import SRD_CONDITION_RULES

    keys = frozenset(SRD_CONDITION_RULES)
    allowed = all_allowed_condition_ids()
    unknown = keys - allowed
    if unknown:
        raise RuntimeError(
            "SRD_CONDITION_RULES keys not in pin or explicit engine rider allowlist: "
            f"{sorted(unknown)}"
        )
    return keys
