<?php
/*
 * Recebe os formulários da página Contato (contato.html) e envia por e-mail.
 *
 * Campos (multipart/form-data): tipo (contato|chamado|instalacao), assunto,
 * email, nome, mensagem, foto (opcional, PNG/JPG/WEBP até 2 MB) e website
 * (armadilha anti-spam: precisa chegar vazio).
 * Resposta: JSON {"ok": true} ou {"ok": false, "erro": "..."}.
 */

// Para onde vai cada tipo de formulário.
const DESTINOS = [
    'contato'    => 'contato@infokings.com.br',
    'chamado'    => 'atendimento@infokings.com.br',
    'instalacao' => 'atendimento@infokings.com.br',
];
// Remetente: use um endereço do próprio domínio do site, senão o e-mail tende a cair no spam.
const REMETENTE = 'site@infokings.com.br';
const FOTO_MAX = 2 * 1024 * 1024;

header('Content-Type: application/json; charset=utf-8');

function responder($ok, $erro = '')
{
    if (!$ok) http_response_code(400);
    echo json_encode($ok ? ['ok' => true] : ['ok' => false, 'erro' => $erro]);
    exit;
}

function campo($nome)
{
    return isset($_POST[$nome]) ? trim((string) $_POST[$nome]) : '';
}

function limpar_cabecalho($v)
{
    return trim(str_replace(["\r", "\n"], ' ', $v));
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') responder(false, 'Método não permitido.');
if (campo('website') !== '') responder(true); // robô: finge sucesso e descarta

$tipo = campo('tipo');
$assunto = limpar_cabecalho(campo('assunto'));
$email = campo('email');
$nome = limpar_cabecalho(campo('nome'));
$mensagem = campo('mensagem');

if (!isset(DESTINOS[$tipo])) responder(false, 'Formulário inválido.');
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) responder(false, 'E-mail inválido.');
if ($assunto === '' || $mensagem === '' || mb_strlen($mensagem) > 20000) responder(false, 'Dados incompletos.');

$foto = null;
if (!empty($_FILES['foto']) && $_FILES['foto']['error'] !== UPLOAD_ERR_NO_FILE) {
    $f = $_FILES['foto'];
    if ($f['error'] !== UPLOAD_ERR_OK || $f['size'] > FOTO_MAX) responder(false, 'Foto inválida.');
    $mime = (new finfo(FILEINFO_MIME_TYPE))->file($f['tmp_name']);
    $ext = ['image/png' => 'png', 'image/jpeg' => 'jpg', 'image/webp' => 'webp'][$mime] ?? null;
    if (!$ext) responder(false, 'Use uma foto em PNG, JPG ou WEBP.');
    $foto = ['mime' => $mime, 'nome' => 'foto.' . $ext, 'dados' => file_get_contents($f['tmp_name'])];
}
if (($tipo === 'chamado' || $tipo === 'instalacao') && !$foto) responder(false, 'Envie a foto.');

$limite = 'ik-' . bin2hex(random_bytes(12));
$cabecalhos = implode("\r\n", [
    'From: Site Info Kings <' . REMETENTE . '>',
    'Reply-To: ' . ($nome !== '' ? '=?UTF-8?B?' . base64_encode($nome) . '?= ' : '') . '<' . $email . '>',
    'MIME-Version: 1.0',
    'Content-Type: multipart/mixed; boundary="' . $limite . '"',
]);

$corpo = "--$limite\r\n"
    . "Content-Type: text/plain; charset=UTF-8\r\n"
    . "Content-Transfer-Encoding: base64\r\n\r\n"
    . chunk_split(base64_encode($mensagem)) . "\r\n";
if ($foto) {
    $corpo .= "--$limite\r\n"
        . "Content-Type: {$foto['mime']}; name=\"{$foto['nome']}\"\r\n"
        . "Content-Transfer-Encoding: base64\r\n"
        . "Content-Disposition: attachment; filename=\"{$foto['nome']}\"\r\n\r\n"
        . chunk_split(base64_encode($foto['dados'])) . "\r\n";
}
$corpo .= "--$limite--\r\n";

$ok = mail(DESTINOS[$tipo], '=?UTF-8?B?' . base64_encode($assunto) . '?=', $corpo, $cabecalhos);
responder($ok, $ok ? '' : 'Falha ao enviar.');
