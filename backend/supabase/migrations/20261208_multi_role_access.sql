ALTER TABLE public.users
    DROP CONSTRAINT IF EXISTS users_role_check;

ALTER TABLE public.users
    ADD CONSTRAINT users_role_check
    CHECK (role IN ('customer', 'staff', 'admin', 'super_admin'));

-- Keep access to role management after migration by promoting the oldest
-- existing admin once, but only when no super admin has been assigned yet.
UPDATE public.users
SET role = 'super_admin'
WHERE id = (
    SELECT id
    FROM public.users
    WHERE role = 'admin'
    ORDER BY id
    LIMIT 1
)
AND NOT EXISTS (
    SELECT 1 FROM public.users WHERE role = 'super_admin'
);

COMMENT ON COLUMN public.users.role IS
    'customer: pemesan tiket; staff: penjualan offline dan check-in; admin: operasional event dan pembayaran; super_admin: seluruh akses admin termasuk pengaturan role.';

ALTER TABLE public.orders
    ADD COLUMN IF NOT EXISTS ticket_used_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS ticket_used_by BIGINT
        REFERENCES public.users(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_orders_ticket_used_at
    ON public.orders(ticket_used_at);
