<?php
// save.php
header('Content-Type: application/json; charset=utf-8');

// Configurações: altere essa senha para algo seguro
$SENHA_ADMIN = 'sebo123';

// Arquivos
$PRODUTOS_FILE = __DIR__ . '/produtos.json';
$UPLOADS_DIR = __DIR__ . '/uploads';

// Criar uploads se não existir
if (!file_exists($UPLOADS_DIR)) {
    mkdir($UPLOADS_DIR, 0755, true);
}

// Lê produtos (cria se não existir)
function ler_produtos($file) {
    if (!file_exists($file)) {
        file_put_contents($file, json_encode([] , JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));
    }
    $json = file_get_contents($file);
    $data = json_decode($json, true);
    if (!is_array($data)) $data = [];
    return $data;
}

function salvar_produtos($file, $data) {
    file_put_contents($file, json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));
}

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    // Retorna produtos.json
    $produtos = ler_produtos($PRODUTOS_FILE);
    echo json_encode($produtos, JSON_UNESCAPED_UNICODE);
    exit;
}

if ($method === 'POST') {
    $action = isset($_POST['action']) ? $_POST['action'] : '';
    $senha = isset($_POST['senha']) ? $_POST['senha'] : '';

    if ($senha !== $SENHA_ADMIN) {
        echo json_encode(['success' => false, 'error' => 'Senha inválida']);
        exit;
    }

    $produtos = ler_produtos($PRODUTOS_FILE);

    if ($action === 'add') {
        $titulo = isset($_POST['titulo']) ? trim($_POST['titulo']) : '';
        $autor = isset($_POST['autor']) ? trim($_POST['autor']) : '';
        $categoria = isset($_POST['categoria']) ? trim($_POST['categoria']) : '';
        $precoOriginal = isset($_POST['precoOriginal']) ? floatval($_POST['precoOriginal']) : 0;
        $precoPromocional = isset($_POST['precoPromocional']) ? floatval($_POST['precoPromocional']) : 0;
        $lancamento = (isset($_POST['lancamento']) && $_POST['lancamento'] == '1') ? true : false;

        if ($titulo === '' || $autor === '' || $categoria === '' || $precoOriginal <= 0 || $precoPromocional <= 0) {
            echo json_encode(['success' => false, 'error' => 'Campos incompletos ou preços inválidos']);
            exit;
        }

        // Tratar imagem (se tiver)
        $imagemUrl = '';
        if (isset($_FILES['imagem']) && isset($_FILES['imagem']['tmp_name']) && is_uploaded_file($_FILES['imagem']['tmp_name'])) {
            $f = $_FILES['imagem'];
            $allowed = ['image/jpeg','image/png','image/gif'];
            if (!in_array($f['type'], $allowed)) {
                echo json_encode(['success' => false, 'error' => 'Formato de imagem não aceito']);
                exit;
            }
            if ($f['size'] > 5 * 1024 * 1024) {
                echo json_encode(['success' => false, 'error' => 'Imagem muito grande (max 5MB)']);
                exit;
            }
            $ext = pathinfo($f['name'], PATHINFO_EXTENSION);
            $novoNome = 'img_' . time() . '_' . bin2hex(random_bytes(4)) . '.' . $ext;
            $destino = $UPLOADS_DIR . '/' . $novoNome;
            if (move_uploaded_file($f['tmp_name'], $destino)) {
                $imagemUrl = 'uploads/' . $novoNome;
            }
        }

        // Se não tem imagem, cria placeholder
        if ($imagemUrl === '') {
            $cores = [
                'cantores' => '8E44AD',
                'atrizes' => '3498DB',
                'atores' => 'E74C3C',
                'celebridades' => '27AE60',
                '+18' => '2C3E50'
            ];
            $cor = isset($cores[$categoria]) ? $cores[$categoria] : '2C3E50';
            $texto = substr(preg_replace('/\s+/', '+', $titulo), 0, 20);
            $imagemUrl = "https://via.placeholder.com/250x300/{$cor}/FFFFFF?text={$texto}";
        }

        // Gerar novo ID
        $ids = array_map(function($p){ return isset($p['id']) ? intval($p['id']) : 0; }, $produtos);
        $novoId = count($ids) ? max($ids) + 1 : 1;

        $novoProduto = [
            'id' => $novoId,
            'titulo' => $titulo,
            'autor' => $autor,
            'categoria' => $categoria,
            'precoOriginal' => $precoOriginal,
            'precoPromocional' => $precoPromocional,
            'imagem' => $imagemUrl,
            'lancamento' => $lancamento
        ];

        $produtos[] = $novoProduto;
        salvar_produtos($PRODUTOS_FILE, $produtos);

        echo json_encode(['success' => true, 'produto' => $novoProduto]);
        exit;
    }

    if ($action === 'delete') {
        $id = isset($_POST['id']) ? intval($_POST['id']) : 0;
        if ($id <= 0) {
            echo json_encode(['success' => false, 'error' => 'ID inválido']);
            exit;
        }
        $encontrado = false;
        foreach ($produtos as $k => $p) {
            if (isset($p['id']) && intval($p['id']) === $id) {
                if (isset($p['imagem']) && strpos($p['imagem'], 'uploads/') === 0) {
                    $path = __DIR__ . '/' . $p['imagem'];
                    if (file_exists($path)) @unlink($path);
                }
                unset($produtos[$k]);
                $encontrado = true;
                break;
            }
        }
        if (!$encontrado) {
            echo json_encode(['success' => false, 'error' => 'Produto não encontrado']);
            exit;
        }
        $produtos = array_values($produtos);
        salvar_produtos($PRODUTOS_FILE, $produtos);
        echo json_encode(['success' => true]);
        exit;
    }

    echo json_encode(['success' => false, 'error' => 'Ação inválida']);
    exit;
}

http_response_code(405);
echo json_encode(['success' => false, 'error' => 'Método não permitido']);
exit;
?>