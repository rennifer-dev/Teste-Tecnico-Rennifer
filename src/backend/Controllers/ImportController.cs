
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Parking.Api.Data;
using Parking.Api.Models;
using Parking.Api.Services;
using System.Text;
using System.Globalization;

namespace Parking.Api.Controllers
{
    [ApiController]
    [Route("api/import")]
    public class ImportController : ControllerBase
    {
        private readonly AppDbContext _db;
        private readonly PlacaService _placa;
        public ImportController(AppDbContext db, PlacaService placa) { _db = db; _placa = placa; }

        [HttpPost("csv")]
        public async Task<IActionResult> ImportCsv()
        {
            if (!Request.HasFormContentType || Request.Form.Files.Count == 0)
                return BadRequest("Envie um arquivo CSV no campo 'file'.");

            var file = Request.Form.Files[0];
            using var s = file.OpenReadStream();
            using var r = new StreamReader(s, Encoding.UTF8);

            int linha = 1, processados = 0, inseridos = 0;
            var erros = new List<object>();
            string? header = await r.ReadLineAsync(); // consome cabeçalho
            while (!r.EndOfStream)
            {
                linha++;
                var raw = await r.ReadLineAsync();
                if (string.IsNullOrWhiteSpace(raw)) continue;
                processados++;

                // CSV simples separado por vírgula: placa,modelo,ano,cliente_identificador,cliente_nome,cliente_telefone,cliente_endereco,mensalista,valor_mensalidade
                try
                {
                    var cols = ParseCsvLine(raw);

                    if (cols.Count != 9)
                        throw new Exception($"Quantidade de colunas inválida. Esperado: 9, recebido: {cols.Count}");

                    var placa = _placa.Sanitizar(cols[0]);
                    var modelo = cols[1];
                    int? ano = int.TryParse(cols[2], out var _ano) ? _ano : null;
                    var cliId = cols[3];
                    var cliNome = cols[4];
                    var cliTel = new string((cols[5] ?? "").Where(char.IsDigit).ToArray());
                    var cliEnd = cols[6];
                    bool mensalista = bool.TryParse(cols[7], out var m) && m;
                    decimal? valorMens = decimal.TryParse(cols[8], NumberStyles.Number, CultureInfo.InvariantCulture, out var vm) ? vm : null;

                    if (!_placa.EhValida(placa)) throw new Exception("Placa inválida");
                    if (await _db.Veiculos.AnyAsync(v => v.Placa == placa)) throw new Exception("Placa duplicada");

                    var cliente = await _db.Clientes.FirstOrDefaultAsync(c => c.Nome == cliNome && c.Telefone == cliTel);
                    if (cliente == null)
                    {
                        cliente = new Cliente { Nome = cliNome, Telefone = cliTel, Endereco = cliEnd, Mensalista = mensalista, ValorMensalidade = valorMens };
                        _db.Clientes.Add(cliente);
                        await _db.SaveChangesAsync();
                    }

                    var agora = DateTime.UtcNow;

                    var v = new Veiculo
                    {
                        Placa = placa,
                        Modelo = modelo,
                        Ano = ano,
                        ClienteId = cliente.Id,
                        DataInclusao = agora
                    };

                    _db.Veiculos.Add(v);

                    _db.VeiculoClienteHistoricos.Add(new VeiculoClienteHistorico
                    {
                        VeiculoId = v.Id,
                        ClienteId = cliente.Id,
                        Inicio = agora,
                        Fim = null
                    });

                    await _db.SaveChangesAsync();
                    inseridos++;
                }
                catch (Exception ex)
                {
                    erros.Add(new
                    {
                        linha,
                        motivo = ex.Message,
                        conteudo = raw
                    });
                }
            }

                return Ok(new { processados, inseridos, erros });
            }
            private static List<string> ParseCsvLine(string line)
            {
                    var result = new List<string>();
                    var current = new StringBuilder();
                    var insideQuotes = false;

                    foreach (var ch in line)
                    {
                        if (ch == '"')
                        {
                            insideQuotes = !insideQuotes;
                            continue;
                        }

                        if (ch == ',' && !insideQuotes)
                        {
                            result.Add(current.ToString().Trim());
                            current.Clear();
                            continue;
                        }

                        current.Append(ch);
                    }

            result.Add(current.ToString().Trim());

            return result;
        }
    }
}
