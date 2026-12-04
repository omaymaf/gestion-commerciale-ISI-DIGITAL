namespace GestionCommerciale.Api.Exceptions;

// Erreur de règle métier (ex : stock insuffisant) -> HTTP 400
public class BusinessException : Exception
{
    public BusinessException(string message) : base(message) { }
}

// Élément introuvable -> HTTP 404
public class NotFoundException : Exception
{
    public NotFoundException(string message) : base(message) { }
}

