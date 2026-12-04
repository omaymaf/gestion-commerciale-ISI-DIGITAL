

namespace GestionCommerciale.Api.Models;

public enum OrderStatus { Draft, Validated, Cancelled }

public class Order
{
    public int Id { get; set; }
    public string OrderNumber { get; set; } = "";
    public int ClientId { get; set; }
    public Client Client { get; set; } = null!;
    public DateTime OrderDate { get; set; } = DateTime.UtcNow;
    public OrderStatus Status { get; set; } = OrderStatus.Draft;
    public decimal TotalHT { get; set; }
    public decimal TotalTTC { get; set; }
    public List<OrderLine> Lines { get; set; } = new();
}

public class OrderLine
{
    public int Id { get; set; }
    public int OrderId { get; set; }
    public int ProductId { get; set; }
    public Product Product { get; set; } = null!;
    public int Quantity { get; set; }
    public decimal UnitPrice { get; set; }   
    public decimal LineTotal { get; set; }
}
