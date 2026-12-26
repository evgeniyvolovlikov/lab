class ResourceNotFoundError(Exception):
    """The requested resource does not exist."""


class ConflictError(Exception):
    """The operation conflicts with the current resource state."""
