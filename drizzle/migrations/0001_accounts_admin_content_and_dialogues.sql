ALTER TABLE public.profiles ADD COLUMN email text NOT NULL DEFAULT '' CHECK (char_length(email) <= 320);
UPDATE public.profiles SET email = COALESCE(auth_users.email, '') FROM auth.users AS auth_users WHERE auth_users.id = profiles.id;
CREATE OR REPLACE FUNCTION public.create_user_profile() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$ BEGIN INSERT INTO public.profiles(id, email, display_name) VALUES (NEW.id, COALESCE(NEW.email, ''), COALESCE(NULLIF(NEW.raw_user_meta_data ->> 'display_name', ''), '')); RETURN NEW; END; $$;
REVOKE EXECUTE ON FUNCTION public.create_user_profile() FROM public, anon, authenticated;

DROP POLICY profiles_select ON public.profiles;
CREATE POLICY profiles_select ON public.profiles FOR SELECT TO authenticated USING (id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin')));
DROP POLICY roles_select ON public.user_roles;
CREATE POLICY roles_select ON public.user_roles FOR SELECT TO authenticated USING (user_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin')));
GRANT INSERT, DELETE ON public.user_roles TO authenticated;
CREATE POLICY roles_admin_insert ON public.user_roles FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY roles_admin_delete ON public.user_roles FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));
CREATE OR REPLACE FUNCTION public.protect_last_admin() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$ BEGIN IF OLD.role = 'admin' AND NOT EXISTS (SELECT 1 FROM public.user_roles WHERE role = 'admin' AND user_id <> OLD.user_id) THEN RAISE EXCEPTION 'No se puede eliminar el último administrador'; END IF; RETURN OLD; END; $$;
REVOKE EXECUTE ON FUNCTION public.protect_last_admin() FROM public, anon, authenticated;
CREATE TRIGGER protect_last_admin_before_delete BEFORE DELETE ON public.user_roles FOR EACH ROW EXECUTE FUNCTION public.protect_last_admin();

CREATE TABLE public.oracle_questions (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), axis text NOT NULL CHECK (char_length(axis) <= 80), level integer NOT NULL CHECK (level BETWEEN 1 AND 5), text text NOT NULL UNIQUE CHECK (char_length(text) BETWEEN 3 AND 1000), tension integer NOT NULL CHECK (tension BETWEEN 0 AND 100), active boolean NOT NULL DEFAULT true, created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.oracle_questions TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.oracle_questions TO authenticated;
GRANT ALL ON public.oracle_questions TO service_role;
ALTER TABLE public.oracle_questions ENABLE ROW LEVEL SECURITY;
CREATE POLICY questions_public_select ON public.oracle_questions FOR SELECT TO anon USING (active = true);
CREATE POLICY questions_auth_select ON public.oracle_questions FOR SELECT TO authenticated USING (active = true OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY questions_admin_insert ON public.oracle_questions FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY questions_admin_update ON public.oracle_questions FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY questions_admin_delete ON public.oracle_questions FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));
CREATE INDEX oracle_questions_active_created_idx ON public.oracle_questions (active, created_at DESC);

CREATE TABLE public.philosophies (id text PRIMARY KEY CHECK (id ~ '^[a-z0-9-]+$' AND char_length(id) <= 80), name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 120), scope text NOT NULL CHECK (char_length(scope) <= 80), description text NOT NULL CHECK (char_length(description) <= 2000), difficulty text NOT NULL CHECK (char_length(difficulty) <= 20), tension text NOT NULL CHECK (char_length(tension) <= 20), rules text[] NOT NULL DEFAULT '{}', active boolean NOT NULL DEFAULT true, created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.philosophies TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.philosophies TO authenticated;
GRANT ALL ON public.philosophies TO service_role;
ALTER TABLE public.philosophies ENABLE ROW LEVEL SECURITY;
CREATE POLICY philosophies_public_select ON public.philosophies FOR SELECT TO anon USING (active = true);
CREATE POLICY philosophies_auth_select ON public.philosophies FOR SELECT TO authenticated USING (active = true OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY philosophies_admin_insert ON public.philosophies FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY philosophies_admin_update ON public.philosophies FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY philosophies_admin_delete ON public.philosophies FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));
CREATE INDEX philosophies_active_created_idx ON public.philosophies (active, created_at DESC);

CREATE TABLE public.saved_dialogues (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE, title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 160), philosophy_id text NOT NULL CHECK (char_length(philosophy_id) <= 80), turns jsonb NOT NULL CHECK (jsonb_typeof(turns) = 'array'), created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT, INSERT, UPDATE, DELETE ON public.saved_dialogues TO authenticated;
GRANT ALL ON public.saved_dialogues TO service_role;
ALTER TABLE public.saved_dialogues ENABLE ROW LEVEL SECURITY;
CREATE POLICY dialogues_select ON public.saved_dialogues FOR SELECT TO authenticated USING (user_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY dialogues_insert ON public.saved_dialogues FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY dialogues_update ON public.saved_dialogues FOR UPDATE TO authenticated USING (user_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin'))) WITH CHECK (user_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY dialogues_delete ON public.saved_dialogues FOR DELETE TO authenticated USING (user_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin')));
CREATE INDEX saved_dialogues_user_created_idx ON public.saved_dialogues (user_id, created_at DESC);

INSERT INTO public.oracle_questions (axis, level, text, tension) VALUES
('MIEDO', 2, '¿A quién beneficia que tengas miedo de hacer esa pregunta?', 90),
('CONTROL', 3, '¿Qué norma sigues sin saber quién la escribió?', 78),
('LEGITIMIDAD', 2, '¿Quién tiene autoridad para decir qué es razonable aquí?', 72),
('SILENCIO', 4, '¿Qué callas para seguir siendo aceptado?', 95),
('SALUD MENTAL', 2, '¿Qué reacción tuya han convertido en síntoma?', 84),
('RESPONSABILIDAD', 3, '¿De quién es la culpa que cargas y no te corresponde?', 80);

INSERT INTO public.philosophies (id, name, scope, description, difficulty, tension, rules) VALUES
('miedo', 'Filosofía Crítica del Miedo', 'general', 'Análisis socrático de los mecanismos de control social a través del miedo, la legitimidad y el silencio', '1-3', '30%-80%', ARRAY['Exige evidencia', 'No tolera vaguedad', 'Exige practicidad', 'Acepta emocional']),
('control', 'Filosofía del Control', 'poder', 'Quién ejerce el control, con qué instrumentos y a qué costo para quien lo obedece', '2-4', '40%-85%', ARRAY['Exige evidencia', 'No tolera vaguedad', 'Exige practicidad']),
('legitimidad', 'Filosofía de la Legitimidad', 'instituciones', 'Cómo una institución convierte la obediencia en algo que parece natural', '2-4', '35%-75%', ARRAY['Exige evidencia', 'No tolera vaguedad', 'Acepta emocional']),
('salud', 'Filosofía de la Salud Mental', 'clínica', 'Qué se patologiza, qué se normaliza y quién decide la frontera', '3-5', '50%-90%', ARRAY['Exige evidencia', 'No tolera vaguedad', 'Acepta emocional']),
('silencio', 'Filosofía del Silencio', 'lenguaje', 'Lo que no se dice sostiene lo que se dice: mapeo de las omisiones necesarias', '1-3', '30%-70%', ARRAY['No tolera vaguedad', 'Exige practicidad', 'Acepta emocional']),
('responsabilidad', 'Filosofía de la Responsabilidad', 'ética', 'Cómo se reparte la culpa y a quién le conviene ese reparto', '2-4', '40%-80%', ARRAY['Exige evidencia', 'Exige practicidad', 'No tolera vaguedad']);