import random


PRIZES: list[tuple[str, str, int, float]] = [
    ("10 coins", "coins", 10, 0.30),
    ("25 coins", "coins", 25, 0.20),
    ("50 coins", "coins", 50, 0.15),
    ("100 coins", "coins", 100, 0.10),
    ("Free spin", "free_spin", 0, 0.15),
    ("Jackpot", "coins", 500, 0.05),
    ("Nothing", "none", 0, 0.05),
]

VIP_TIERS = {
    "bronze": {"min_spins": 0, "multiplier": 1.0},
    "silver": {"min_spins": 50, "multiplier": 1.15},
    "gold": {"min_spins": 200, "multiplier": 1.30},
    "diamond": {"min_spins": 1000, "multiplier": 1.50},
}


def pick_prize() -> tuple[str, str, int]:
    names = [(name, prize_type, prize_value) for name, prize_type, prize_value, _weight in PRIZES]
    weights = [weight for *_rest, weight in PRIZES]
    return random.choices(names, weights=weights, k=1)[0]


def get_vip_tier(total_spins: int) -> str:
    current_tier = "bronze"
    for tier_name, config in VIP_TIERS.items():
        if total_spins >= config["min_spins"]:
            current_tier = tier_name
    return current_tier


def apply_vip_multiplier(coins_won: int, tier: str) -> int:
    multiplier = VIP_TIERS.get(tier, VIP_TIERS["bronze"])["multiplier"]
    return int(round(coins_won * multiplier))


def get_spins_to_next_tier(total_spins: int, current_tier: str) -> int:
    ordered = list(VIP_TIERS.items())
    for index, (tier_name, config) in enumerate(ordered):
        if tier_name != current_tier:
            continue
        if index == len(ordered) - 1:
            return 0
        next_config = ordered[index + 1][1]
        return max(next_config["min_spins"] - total_spins, 0)
    return 0


def build_reel_result(prize_type: str, coins_won: int) -> list[str]:
    if prize_type == "coins" and coins_won >= 500:
        return ["7️⃣", "7️⃣", "7️⃣"]
    if prize_type == "coins" and coins_won >= 100:
        return ["💎", "💎", "💎"]
    if prize_type == "coins" and coins_won >= 50:
        return ["⭐", "⭐", "⭐"]
    if prize_type == "coins" and coins_won >= 25:
        return ["🍇", "🍇", "🍇"]
    if prize_type == "coins" and coins_won >= 10:
        trailing = random.choice(["🍋", "🍊", "🍇", "💎", "⭐", "7️⃣"])
        return ["🍒", "🍒", trailing]
    if prize_type == "free_spin":
        return ["🍊", "🍊", "🍊"]

    combos = [
        ["🍒", "🍋", "🍇"],
        ["🍊", "⭐", "💎"],
        ["🍋", "7️⃣", "🍒"],
        ["💎", "🍇", "🍊"],
    ]
    return random.choice(combos)
