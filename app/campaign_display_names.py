"""Player-facing labels for campaign codenames.

Persistence keys in saves remain snake_case prefixes (``green_hand_*``, ``echo_ward_*``, …).
Use this module in comments, logs, and future UI helpers — not as replacement flag names.
"""

from __future__ import annotations

# Flag / module prefix → English label shown in journal and shrine copy.
CAMPAIGN_CODENAME_DISPLAY: dict[str, str] = {
    "chapter_one": "Chapter One",
    "green_hand": "Green Hand",
    "echo_ward": "Echo Ward",
    "silt_heart": "silt-heart",
    "broken_moon": "The Broken Moon Wharf",
    "echo_shard": "echo shard",
    "soft_ledger": "Soft Ledger",
    "moonbroken_landing": "The Moonbroken Landing",
    "north_brass_yard": "The North Brass Yard",
    "vault_of_echoes": "The Vault of Echoes",
    "forgotten_crypt": "The Forgotten Crypt",
    "shrine_of_the_forgotten": "The Shrine of the Forgotten",
}

# Rada build-queue slice ids → spoken product name (numeric id unchanged in CANONICAL_PRIORITY).
RADA_SLICE_PRODUCT_NAMES: dict[str, str] = {
    "6a": "green-hand-handoff",
    "6b": "echo-ward-continuity",
    "6c": "chapter-one-spine-e2e",
}