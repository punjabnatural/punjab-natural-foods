CREATE TABLE order_notifications (
  id         BIGSERIAL PRIMARY KEY,
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  order_id   INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  read_at    TIMESTAMPTZ,
  UNIQUE (user_id, order_id)
);

CREATE INDEX idx_order_notifications_unread
  ON order_notifications(user_id, created_at DESC)
  WHERE read_at IS NULL;

CREATE INDEX idx_order_notifications_user_created
  ON order_notifications(user_id, created_at DESC);
