"""Regression checks for the read-only Chapter One progression audit tool."""

import pytest

from tools.progression_scenarios import simulate_pre_bell


@pytest.mark.parametrize("seed", [0, 42, 99])
def test_pre_bell_simulation_reaches_bell_warden_level(seed: int):
    result = simulate_pre_bell(seed, crypt_relic=False, target_level=3)

    assert result["reached_target"] is True
    assert result["wins"] >= 3
    assert result["fights"] >= result["wins"]
