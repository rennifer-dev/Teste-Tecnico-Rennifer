
using Microsoft.EntityFrameworkCore;
using Parking.Api.Data;
using Parking.Api.Models;

namespace Parking.Api.Services
{
    public class FaturamentoService
    {
        private readonly AppDbContext _db;
        public FaturamentoService(AppDbContext db) => _db = db;

        // BUG proposital: usa dono ATUAL do veículo em vez do dono NA DATA DE CORTE
       public async Task<List<Fatura>> GerarAsync(string competencia, CancellationToken ct = default)
    {
        // competencia formato yyyy-MM
        var part = competencia.Split('-');
        var ano = int.Parse(part[0]);
        var mes = int.Parse(part[1]);

        var inicioCompetencia = new DateTime(ano, mes, 1, 0, 0, 0, DateTimeKind.Utc);
        var fimCompetenciaExclusivo = inicioCompetencia.AddMonths(1);
        var diasDoMes = DateTime.DaysInMonth(ano, mes);

        var mensalistas = await _db.Clientes
            .Where(c => c.Mensalista)
            .AsNoTracking()
            .ToListAsync(ct);

        var criadas = new List<Fatura>();

        foreach (var cli in mensalistas)
        {
            var existente = await _db.Faturas
                .FirstOrDefaultAsync(f => f.ClienteId == cli.Id && f.Competencia == competencia, ct);

            if (existente != null)
                continue;

            var historicos = await _db.VeiculoClienteHistoricos
                .Where(h =>
                    h.ClienteId == cli.Id &&
                    h.Inicio < fimCompetenciaExclusivo &&
                    (h.Fim == null || h.Fim >= inicioCompetencia)
                )
                .AsNoTracking()
                .ToListAsync(ct);

            if (!historicos.Any())
                continue;

            var diasComVinculo = new HashSet<DateTime>();
            var veiculosIds = new HashSet<Guid>();

            foreach (var h in historicos)
            {
                veiculosIds.Add(h.VeiculoId);

                var inicio = h.Inicio < inicioCompetencia ? inicioCompetencia : h.Inicio;
                var fim = h.Fim.HasValue && h.Fim.Value < fimCompetenciaExclusivo
                    ? h.Fim.Value
                    : fimCompetenciaExclusivo;

                var primeiroDia = inicio.Date;
                var ultimoDia = fim.AddTicks(-1).Date;

                for (var dia = primeiroDia; dia <= ultimoDia; dia = dia.AddDays(1))
                {
                    diasComVinculo.Add(dia);
                }
            }

            var diasFaturados = diasComVinculo.Count;
            var valorBase = cli.ValorMensalidade ?? 0m;
            var valorProporcional = Math.Round((valorBase / diasDoMes) * diasFaturados, 2);

            var fat = new Fatura
            {
                Competencia = competencia,
                ClienteId = cli.Id,
                Valor = valorProporcional,
                Observacao = $"Faturamento proporcional: {diasFaturados}/{diasDoMes} dias com veículo associado."
            };

            foreach (var veiculoId in veiculosIds)
            {
                fat.Veiculos.Add(new FaturaVeiculo
                {
                    FaturaId = fat.Id,
                    VeiculoId = veiculoId
                });
            }

            _db.Faturas.Add(fat);
            criadas.Add(fat);
        }

        await _db.SaveChangesAsync(ct);

        return criadas;
    }
    }
}
