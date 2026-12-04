using GestionCommerciale.Api.DTOs;
using GestionCommerciale.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace GestionCommerciale.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/orders")]
public class OrdersController : ControllerBase
{
    private readonly IOrderService _service;

    public OrdersController(IOrderService service) => _service = service;

    [HttpGet]
    public async Task<ActionResult<List<OrderDto>>> GetAll() => await _service.GetAllAsync();

    [HttpGet("{id}")]
    public async Task<ActionResult<OrderDto>> Get(int id) => await _service.GetByIdAsync(id);

    [HttpPost]
    public async Task<ActionResult<OrderDto>> Create(OrderInputDto input)
    {
        var created = await _service.CreateAsync(input);
        return CreatedAtAction(nameof(Get), new { id = created.Id }, created);
    }

    [HttpPut("{id}")]
    public async Task<ActionResult<OrderDto>> Update(int id, OrderInputDto input)
        => await _service.UpdateAsync(id, input);

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(int id)
    {
        await _service.DeleteAsync(id);
        return NoContent();
    }

    [HttpPost("{id}/validate")]
    public async Task<ActionResult<OrderDto>> Validate(int id)
        => await _service.ValidateAsync(id);
}
