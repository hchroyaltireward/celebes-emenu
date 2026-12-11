BEGIN;
CREATE TABLE IF NOT EXISTS em_users(phone text PRIMARY KEY,name text NOT NULL,role text NOT NULL CHECK(role IN ('plus','inventory','cashier')),hash text NOT NULL,active boolean NOT NULL DEFAULT true);
CREATE TABLE IF NOT EXISTS em_items(id text PRIMARY KEY,service text NOT NULL CHECK(service IN ('room','drugstore','laundry')),category text NOT NULL,name text NOT NULL,price integer NOT NULL CHECK(price>0),stock integer CHECK(stock>=0),active boolean NOT NULL DEFAULT true);
CREATE TABLE IF NOT EXISTS em_orders(id uuid PRIMARY KEY,room text NOT NULL,guest text NOT NULL,wa text NOT NULL,service text NOT NULL,items jsonb NOT NULL,total integer NOT NULL,status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','confirmed','cancelled')),bill text UNIQUE,reason text,created timestamptz NOT NULL DEFAULT now(),actor text,updated timestamptz);
CREATE TABLE IF NOT EXISTS em_audit(id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,actor text NOT NULL,action text NOT NULL,detail jsonb NOT NULL,created timestamptz NOT NULL DEFAULT now());
COMMIT;
