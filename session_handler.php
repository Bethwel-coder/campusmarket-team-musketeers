<?php

class CampusMarketSessionHandler implements SessionHandlerInterface
{
    
    private $pdo;
    
    private $lifetime;

    public function __construct(PDO $pdo, $lifetime = 1800)
    {
        $this->pdo = $pdo;
        $this->lifetime = (int) $lifetime;
    }

    public function open($savePath, $sessionName): bool
    {
        return true;
    }

    public function close(): bool
    {
        return true;
    }

    public function read($id): string|false
    {
        try {
            $stmt = $this->pdo->prepare(
                'SELECT data FROM sessions WHERE session_id = :id AND expires_at > NOW()'
            );
            $stmt->execute(array(':id' => $id));
            $row = $stmt->fetch(PDO::FETCH_ASSOC);
            return $row ? (string) $row['data'] : '';
        } catch (PDOException $e) {
            return '';
        }
    }

    public function write($id, $data): bool
    {
        try {
            
            
            
            $check = $this->pdo->prepare('SELECT session_id FROM sessions WHERE session_id = :id');
            $check->execute(array(':id' => $id));
            $exists = (bool) $check->fetch(PDO::FETCH_ASSOC);

            if ($exists) {
                $stmt = $this->pdo->prepare(
                    'UPDATE sessions
                        SET data = :data,
                            last_activity = NOW(),
                            expires_at = DATE_ADD(NOW(), INTERVAL :life SECOND)
                      WHERE session_id = :id'
                );
            } else {
                $stmt = $this->pdo->prepare(
                    'INSERT INTO sessions (session_id, data, last_activity, expires_at)
                     VALUES (:id, :data, NOW(), DATE_ADD(NOW(), INTERVAL :life SECOND))'
                );
            }

            $stmt->bindValue(':id', $id);
            $stmt->bindValue(':data', $data);
            $stmt->bindValue(':life', $this->lifetime, PDO::PARAM_INT);
            return $stmt->execute();
        } catch (PDOException $e) {
            return false;
        }
    }

    public function destroy($id): bool
    {
        try {
            $stmt = $this->pdo->prepare('DELETE FROM sessions WHERE session_id = :id');
            return $stmt->execute(array(':id' => $id));
        } catch (PDOException $e) {
            return false;
        }
    }

    public function gc($maxLifetime): int|false
    {
        try {
            $stmt = $this->pdo->prepare('DELETE FROM sessions WHERE expires_at < NOW()');
            $stmt->execute();
            return $stmt->rowCount();
        } catch (PDOException $e) {
            return false;
        }
    }
}
