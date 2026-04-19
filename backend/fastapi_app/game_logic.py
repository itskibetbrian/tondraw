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


def pick_prize() -> tuple[str, str, int]:
    names = [(name, prize_type, prize_value) for name, prize_type, prize_value, _weight in PRIZES]
    weights = [weight for *_rest, weight in PRIZES]
    return random.choices(names, weights=weights, k=1)[0]

