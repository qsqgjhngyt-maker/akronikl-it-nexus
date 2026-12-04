def register(connection, employee, key, equipment, description):
    """Implement the registration branch described in the M3 worksheet."""
    # Confirm that the synthetic employee exists.
    # Decide whether the scoped key is new, an exact repeat, or a conflict.
    # For a new valid request, save the request and dispatch job atomically.
    # Only expose the newly allocated number after the transaction succeeds.
    return "not_implemented", None
