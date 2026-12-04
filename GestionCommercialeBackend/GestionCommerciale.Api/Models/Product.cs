using System.ComponentModel.DataAnnotations;

namespace GestionCommerciale.Api.Models
{
    public class Product
    {
        public int Id { get; set; }
        [Required, MaxLength(50)] public string Reference { get; set; } = "";
        [Required, MaxLength(150)] public string Name { get; set; } = "";
        [MaxLength(500)] public string? Description { get; set; }
        [Range(0.01, 1000000, ErrorMessage = "Le prix doit être supérieur à zéro")]
        public decimal UnitPriceHT { get; set; }
        [Range(0, int.MaxValue, ErrorMessage = "Le stock ne peut pas être négatif")]
        public int StockQuantity { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}
