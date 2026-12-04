using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace GestionCommerciale.Api.Models
{
    public class Client
    {
        public int Id { get; set; }
        [Required, MaxLength(100)] public string LastName { get; set; } = "";
        [Required, MaxLength(150)] public string FirstNameOrCompany { get; set; } = "";
        [Required, EmailAddress, MaxLength(150)] public string Email { get; set; } = "";
        [MaxLength(30)] public string? Phone { get; set; }
        [MaxLength(300)] public string? Address { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        [JsonIgnore] public List<Order> Orders { get; set; } = new();
    }
}
