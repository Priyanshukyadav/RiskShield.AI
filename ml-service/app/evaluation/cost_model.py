def calculate_financial_cost(fp, fn, false_positive_cost=10.0, false_negative_cost=500.0):
    """
    Calculates estimated financial cost based on FP and FN counts.
    - false_positive_cost: Cost of user friction / analyst review (e.g. 10.0)
    - false_negative_cost: Cost of missed fraud transaction (e.g. 500.0)
    """
    fp_cost = fp * false_positive_cost
    fn_cost = fn * false_negative_cost
    total_cost = fp_cost + fn_cost
    return {
        'false_positive_cost': fp_cost,
        'false_negative_cost': fn_cost,
        'total_cost': total_cost
    }
