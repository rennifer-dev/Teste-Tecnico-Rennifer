namespace Parking.Api.Models
{
    public class VeiculoClienteHistorico
    {
        public Guid Id { get; set; } = Guid.NewGuid();

        public Guid VeiculoId { get; set; }
        public Veiculo? Veiculo { get; set; }

        public Guid ClienteId { get; set; }
        public Cliente? Cliente { get; set; }

        public DateTime Inicio { get; set; } = DateTime.UtcNow;
        public DateTime? Fim { get; set; }
    }
}