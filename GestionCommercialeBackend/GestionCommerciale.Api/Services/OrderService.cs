using GestionCommerciale.Api.Data;
using GestionCommerciale.Api.DTOs;
using GestionCommerciale.Api.Exceptions;
using GestionCommerciale.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace GestionCommerciale.Api.Services;

public interface IOrderService
{
    Task<List<OrderDto>> GetAllAsync();
    Task<OrderDto> GetByIdAsync(int id);
    Task<OrderDto> CreateAsync(OrderInputDto input);
    Task<OrderDto> UpdateAsync(int id, OrderInputDto input);
    Task DeleteAsync(int id);
    Task<OrderDto> ValidateAsync(int id);
}

public class OrderService : IOrderService
{
    private readonly AppDbContext _db;
    private readonly decimal _vatRate;

    public OrderService(AppDbContext db, IConfiguration config)
    {
        _db = db;
        _vatRate = config.GetValue<decimal?>("VatRate") ?? 0.19m;   // TVA lue dans appsettings.json
    }

    public async Task<List<OrderDto>> GetAllAsync()
    {
        var orders = await Query().OrderByDescending(o => o.OrderDate).ToListAsync();
        return orders.Select(ToDto).ToList();
    }

    public async Task<OrderDto> GetByIdAsync(int id) => ToDto(await LoadAsync(id));

    public async Task<OrderDto> CreateAsync(OrderInputDto input)
    {
        await EnsureClientExistsAsync(input.ClientId);

        var order = new Order
        {
            OrderNumber = $"CMD-{DateTime.UtcNow:yyyyMMdd}-{Guid.NewGuid().ToString()[..6].ToUpper()}",
            ClientId = input.ClientId,
            Lines = await BuildLinesAsync(input.Lines)
        };
        Recalculate(order);

        _db.Orders.Add(order);
        await _db.SaveChangesAsync();
        return await GetByIdAsync(order.Id);
    }

    public async Task<OrderDto> UpdateAsync(int id, OrderInputDto input)
    {
        var order = await LoadAsync(id);
        EnsureDraft(order, "modifier");
        await EnsureClientExistsAsync(input.ClientId);

        order.ClientId = input.ClientId;
        order.Lines.Clear();                                    // on remplace toutes les lignes
        order.Lines.AddRange(await BuildLinesAsync(input.Lines));
        Recalculate(order);

        await _db.SaveChangesAsync();
        return await GetByIdAsync(id);
    }

    public async Task DeleteAsync(int id)
    {
        var order = await LoadAsync(id);
        EnsureDraft(order, "supprimer");
        _db.Orders.Remove(order);
        await _db.SaveChangesAsync();
    }

    public async Task<OrderDto> ValidateAsync(int id)
    {
        await using var transaction = await _db.Database.BeginTransactionAsync();

        var order = await LoadAsync(id);
        EnsureDraft(order, "valider");

        foreach (var line in order.Lines)
        {
            if (line.Quantity > line.Product.StockQuantity)
                throw new BusinessException(
                    $"Stock insuffisant pour {line.Product.Name} (disponible : {line.Product.StockQuantity})");

            line.Product.StockQuantity -= line.Quantity;        // mise à jour du stock
        }

        order.Status = OrderStatus.Validated;
        await _db.SaveChangesAsync();
        await transaction.CommitAsync();                        // tout ou rien
        return ToDto(order);
    }

    // ---------- méthodes privées ----------

    // Requête de base : commande + client + lignes + produits de chaque ligne
    private IQueryable<Order> Query() =>
        _db.Orders.Include(o => o.Client).Include(o => o.Lines).ThenInclude(l => l.Product);

    private async Task<Order> LoadAsync(int id) =>
        await Query().FirstOrDefaultAsync(o => o.Id == id)
        ?? throw new NotFoundException("Commande introuvable");

    private async Task EnsureClientExistsAsync(int clientId)
    {
        if (!await _db.Clients.AnyAsync(c => c.Id == clientId))
            throw new BusinessException("Le client est obligatoire et doit exister");
    }

    private static void EnsureDraft(Order order, string action)
    {
        if (order.Status != OrderStatus.Draft)
            throw new BusinessException($"Impossible de {action} une commande qui n'est pas en brouillon");
    }

    private async Task<List<OrderLine>> BuildLinesAsync(List<OrderLineInputDto> inputs)
    {
        if (inputs.Count == 0)
            throw new BusinessException("La commande doit contenir au moins une ligne");

        var lines = new List<OrderLine>();
        foreach (var input in inputs)
        {
            if (input.Quantity <= 0)
                throw new BusinessException("La quantité doit être supérieure à zéro");

            var product = await _db.Products.FindAsync(input.ProductId)
                ?? throw new NotFoundException($"Produit {input.ProductId} introuvable");

            if (input.Quantity > product.StockQuantity)
                throw new BusinessException(
                    $"Stock insuffisant pour {product.Name} (disponible : {product.StockQuantity})");

            lines.Add(new OrderLine
            {
                Product = product,
                ProductId = product.Id,
                Quantity = input.Quantity,
                UnitPrice = product.UnitPriceHT        // le prix vient de la base, pas du navigateur
            });
        }
        return lines;
    }

    private void Recalculate(Order order)
    {
        foreach (var line in order.Lines)
            line.LineTotal = line.Quantity * line.UnitPrice;        // total ligne

        order.TotalHT = order.Lines.Sum(l => l.LineTotal);          // somme des lignes
        order.TotalTTC = Math.Round(order.TotalHT * (1 + _vatRate), 2);   // HT + TVA 19 %
    }

    private static OrderDto ToDto(Order o) => new(
        o.Id, o.OrderNumber, o.ClientId,
        $"{o.Client.FirstNameOrCompany} {o.Client.LastName}",
        o.OrderDate, o.Status.ToString(), o.TotalHT, o.TotalTTC,
        o.Lines.Select(l => new OrderLineDto(
            l.ProductId, l.Product.Name, l.Quantity, l.UnitPrice, l.LineTotal)).ToList());
}
