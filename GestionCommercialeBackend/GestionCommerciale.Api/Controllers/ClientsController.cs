using GestionCommerciale.Api.Models;
using GestionCommerciale.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace GestionCommerciale.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/clients")]
public class ClientsController : ControllerBase
{
    private readonly IClientService _service;

    public ClientsController(IClientService service) => _service = service;

    [HttpGet]
    public async Task<ActionResult<List<Client>>> GetAll() => await _service.GetAllAsync();

    [HttpGet("{id}")]
    public async Task<ActionResult<Client>> Get(int id) => await _service.GetByIdAsync(id);

    [HttpPost]
    public async Task<ActionResult<Client>> Create(Client client)
    {
        var created = await _service.CreateAsync(client);
        return CreatedAtAction(nameof(Get), new { id = created.Id }, created);   // HTTP 201
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> Update(int id, Client client)
    {
        await _service.UpdateAsync(id, client);
        return NoContent();                                                       // HTTP 204
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(int id)
    {
        await _service.DeleteAsync(id);
        return NoContent();
    }
}
