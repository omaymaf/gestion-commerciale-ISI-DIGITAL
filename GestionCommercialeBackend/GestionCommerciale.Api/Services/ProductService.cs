using GestionCommerciale.Api.Data;
using GestionCommerciale.Api.Exceptions;
using GestionCommerciale.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace GestionCommerciale.Api.Services;

public interface IProductService
{
    Task<List<Product>> GetAllAsync();
    Task<Product> GetByIdAsync(int id);
    Task<Product> CreateAsync(Product product);
    Task UpdateAsync(int id, Product data);
    Task DeleteAsync(int id);
}

public class ProductService : IProductService
{
    private readonly AppDbContext _db;

    public ProductService(AppDbContext db) => _db = db;

    public Task<List<Product>> GetAllAsync() =>
        _db.Products.OrderBy(p => p.Name).ToListAsync();

    public async Task<Product> GetByIdAsync(int id) =>
        await _db.Products.FindAsync(id) ?? throw new NotFoundException("Produit introuvable");

    public async Task<Product> CreateAsync(Product product)
    {
        await EnsureReferenceIsUniqueAsync(product.Reference, 0);
        product.Id = 0;
        product.CreatedAt = DateTime.UtcNow;
        _db.Products.Add(product);
        await _db.SaveChangesAsync();
        return product;
    }

    public async Task UpdateAsync(int id, Product data)
    {
        var product = await GetByIdAsync(id);
        await EnsureReferenceIsUniqueAsync(data.Reference, id);
        product.Reference = data.Reference;
        product.Name = data.Name;
        product.Description = data.Description;
        product.UnitPriceHT = data.UnitPriceHT;
        product.StockQuantity = data.StockQuantity;
        await _db.SaveChangesAsync();
    }

    public async Task DeleteAsync(int id)
    {
        var product = await GetByIdAsync(id);
        if (await _db.OrderLines.AnyAsync(l => l.ProductId == id))
            throw new BusinessException("Impossible de supprimer un produit présent dans des commandes");
        _db.Products.Remove(product);
        await _db.SaveChangesAsync();
    }

    // La référence doit être unique (on ignore le produit lui-même lors d'une modification)
    private async Task EnsureReferenceIsUniqueAsync(string reference, int currentId)
    {
        if (await _db.Products.AnyAsync(p => p.Reference == reference && p.Id != currentId))
            throw new BusinessException("Cette référence existe déjà");
    }
}
