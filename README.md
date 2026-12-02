# BRITSHSCHOOL
COLEGIO BRITSH SCHOOL  
CRIAR CAMPO NO CADASTRO DE ALUNOS PARA LISTAR HISTORICO DE MARCAÇOES QUANDO O ALUNO TROCAR A MATRICULA 

## Site Info Kings

Site estático gerado a partir do layout "Site Info Kings" (Design no Claude).

| Página | Arquivo |
| --- | --- |
| Home | `index.html` |
| Controle de Acesso | `controle-de-acesso.html` |
| Controle de Ponto | `controle-de-ponto.html` |
| Frequência Escolar | `frequencia-escolar.html` |
| Catracas | `catracas.html` |
| Blog | `blog.html` |
| Contato | `contato.html` |

- `assets/css/site.css`: estilos base e regras de celular do layout.
- `assets/js/dc-runtime.js`: liga as marcações `{{...}}`/`<sc-if>` de cada página ao seu `class Component` (abas, filtro do blog, formulários de contato, chamado e instalação).
- `enviar.php`: recebe os formulários da página Contato e envia por e-mail (`mail()` do PHP). Ajuste `DESTINOS` e `REMETENTE` no topo do arquivo. Aberta como arquivo local (`file://`), a página só simula o envio.

Para testar localmente: `php -S localhost:8000` e abra http://localhost:8000.
