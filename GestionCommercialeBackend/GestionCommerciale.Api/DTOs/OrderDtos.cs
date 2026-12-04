using System.ComponentModel.DataAnnotations;

namespace GestionCommerciale.Api.DTOs;

public class OrderLineInputDto
{
    [Range(1, int.MaxValue, ErrorMessage = "Le produit est obligatoire")]
    public int ProductId { get; set; }
    [Range(1, int.MaxValue, ErrorMessage = "La quantité doit être supérieure à zéro")]
    public int Quantity { get; set; }
}

public class OrderInputDto
{
    [Range(1, int.MaxValue, ErrorMessage = "Le client est obligatoire")]
    public int ClientId { get; set; }
    [MinLength(1, ErrorMessage = "La commande doit contenir au moins une ligne")]
    public List<OrderLineInputDto> Lines { get; set; } = new();
}

public record OrderLineDto(int ProductId, string ProductName, int Quantity, decimal UnitPrice, decimal LineTotal);

public record OrderDto(int Id, string OrderNumber, int ClientId, string ClientName,
    DateTime OrderDate, string Status, decimal TotalHT, decimal TotalTTC, List<OrderLineDto> Lines);



