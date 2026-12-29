"""When narrator credits are held for a committed turn (decoupled from costs_adventure_mana)."""

from __future__ import annotations

from .engine import economy


def narration_charge_applies(
    *,
    billing_tier: str,
    state_changed: bool,
    action_rejected: bool = False,
    outcome_status: str | None = None,
) -> bool:
    """Whether a committed response may hold paid narration credits.

    ``state_changed`` alone is not enough to classify a response.  An accepted
    ``narrative_only`` story moment is journaled and sent to the paid narrator,
    even though it deliberately changes no engine state.  It is therefore a
    delivered Normal service and must be charged (and refunded if delivery
    falls back).  Rejections, clarifications, and genuine no-ops remain free.
    """
    if billing_tier == "lite" or action_rejected:
        return False
    if not state_changed and outcome_status != "narrative_only":
        return False
    from .ai.registry import has_external_paid_narration_provider
    from .settings import get_settings

    if not has_external_paid_narration_provider(get_settings()):
        return False
    return economy.turn_cost(billing_tier) > 0
