using GestionCommerciale.Api.Data;
using GestionCommerciale.Api.Exceptions;
using GestionCommerciale.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace GestionCommerciale.Api.Services;

public interface IClientService
{
    Task<List<Client>> GetAllAsync();
    Task<Client> GetByIdAsync(int id);
    Task<Client> CreateAsync(Client client);
    Task UpdateAsync(int id, Client data);
    Task DeleteAsync(int id);
}

public class ClientService : IClientService
{
    private readonly AppDbContext _db;
    public ClientService(AppDbContext db) => _db = db;   // injecté automatiquement

    public Task<List<Client>> GetAllAsync() =>
        _db.Clients.OrderBy(c => c.LastName).ToListAsync();

    public async Task<Client> GetByIdAsync(int id) =>
        await _db.Clients.FindAsync(id) ?? throw new NotFoundException("Client introuvable");

    public async Task<Client> CreateAsync(Client client)
    {
        client.Id = 0;                       // l'identifiant est géré par la base
        client.CreatedAt = DateTime.UtcNow;
        _db.Clients.Add(client);
        await _db.SaveChangesAsync();
        return client;
    }

    public async Task UpdateAsync(int id, Client data)
    {
        var client = await GetByIdAsync(id);
        client.LastName = data.LastName;
        client.FirstNameOrCompany = data.FirstNameOrCompany;
        client.Email = data.Email;
        client.Phone = data.Phone;
        client.Address = data.Address;
        await _db.SaveChangesAsync();
    }

    public async Task DeleteAsync(int id)
    {
        var client = await GetByIdAsync(id);
        if (await _db.Orders.AnyAsync(o => o.ClientId == id))
            throw new BusinessException("Impossible de supprimer un client qui a des commandes");
        _db.Clients.Remove(client);
        await _db.SaveChangesAsync();
    }
}
