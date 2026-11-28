using System.Net;
using System.Net.Http.Json;

namespace backend.Tests;

public class SessaoMiddlewareTests : IClassFixture<ApiFactory>
{
    private readonly ApiFactory _f;

    public SessaoMiddlewareTests(ApiFactory f)
    {
        _f = f;
        _f.Limpar();
    }

    // Client sem o header padrão de session-token
    private HttpClient SemHeader()
    {
        var c = _f.CreateClient();
        c.DefaultRequestHeaders.Remove("session-token");
        return c;
    }

    private void InserirSessao(string token, string ultimoUso)
    {
        using var conn = _f.AbrirConexao();
        using var cmd = conn.CreateCommand();
        cmd.CommandText = "INSERT INTO Current_sessions (session_token, last_used) VALUES ($t, $u)";
        cmd.Parameters.AddWithValue("$t", token);
        cmd.Parameters.AddWithValue("$u", ultimoUso);
        cmd.ExecuteNonQuery();
    }

    private string? LerUltimoUso(string token)
    {
        using var conn = _f.AbrirConexao();
        using var cmd = conn.CreateCommand();
        cmd.CommandText = "SELECT last_used FROM Current_sessions WHERE session_token = $t";
        cmd.Parameters.AddWithValue("$t", token);
        return cmd.ExecuteScalar() as string;
    }

    [Fact]
    public async Task Sem_token_retorna_401()
    {
        var resp = await SemHeader().GetAsync("/clientes");

        Assert.Equal(HttpStatusCode.Unauthorized, resp.StatusCode);
    }

    [Fact]
    public async Task Token_inexistente_retorna_401()
    {
        var c = SemHeader();
        c.DefaultRequestHeaders.Add("session-token", new string('f', 32));

        var resp = await c.GetAsync("/clientes");

        Assert.Equal(HttpStatusCode.Unauthorized, resp.StatusCode);
    }

    [Fact]
    public async Task Token_expirado_retorna_401_e_e_removido()
    {
        string expirado = new string('a', 32);
        string haNoveHoras = DateTime.UtcNow.AddHours(-9).ToString("yyyy-MM-dd HH:mm:ss");
        InserirSessao(expirado, haNoveHoras);

        var c = SemHeader();
        c.DefaultRequestHeaders.Add("session-token", expirado);
        var resp = await c.GetAsync("/clientes");

        Assert.Equal(HttpStatusCode.Unauthorized, resp.StatusCode);
        Assert.Null(LerUltimoUso(expirado));
    }

    [Fact]
    public async Task Token_valido_retorna_200()
    {
        var resp = await _f.CreateClient().GetAsync("/clientes");

        Assert.Equal(HttpStatusCode.OK, resp.StatusCode);
    }

    [Fact]
    public async Task Token_valido_atualiza_ultimo_uso()
    {
        string token = new string('b', 32);
        string haDuasHoras = DateTime.UtcNow.AddHours(-2).ToString("yyyy-MM-dd HH:mm:ss");
        InserirSessao(token, haDuasHoras);

        var c = SemHeader();
        c.DefaultRequestHeaders.Add("session-token", token);
        var resp = await c.GetAsync("/clientes");

        Assert.Equal(HttpStatusCode.OK, resp.StatusCode);
        Assert.NotEqual(haDuasHoras, LerUltimoUso(token));
    }

    [Fact]
    public async Task Login_e_publico_e_nao_exige_token()
    {
        // Cria o funcionário usando o client autenticado
        var criar = await _f.CreateClient().PostAsJsonAsync("/employee",
            new { name = "Maria", role = "Recepcionista", login = "maria", password = "senha123" });
        Assert.Equal(HttpStatusCode.Created, criar.StatusCode);

        // Login sem nenhum header
        var resp = await SemHeader().PostAsJsonAsync("/login",
            new { login = "maria", password = "senha123" });

        Assert.Equal(HttpStatusCode.OK, resp.StatusCode);
    }

    [Fact]
    public async Task Rota_protegida_sem_token_nao_altera_o_banco()
    {
        var resp = await SemHeader().PostAsJsonAsync("/clientes",
            new { name = "Ana", cpf = "99999999999", telefone = "48999999999", address = "Rua A, 1" });

        Assert.Equal(HttpStatusCode.Unauthorized, resp.StatusCode);

        using var conn = _f.AbrirConexao();
        using var cmd = conn.CreateCommand();
        cmd.CommandText = "SELECT COUNT(*) FROM Membros";
        Assert.Equal(0L, (long)cmd.ExecuteScalar()!);
    }
}
