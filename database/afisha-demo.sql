--
-- PostgreSQL database dump
--

\restrict 5FV7QCWCNEStXDDDaOGLqknwPyy3BZ46WCdoDlD0B97iPoqBHOjO94Itpq5H9aB

-- Dumped from database version 19.0
-- Dumped by pg_dump version 19.0

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

ALTER TABLE IF EXISTS ONLY public.registrations DROP CONSTRAINT IF EXISTS "FK_c082d66f7080c743a96c1e91807";
ALTER TABLE IF EXISTS ONLY public.venues DROP CONSTRAINT IF EXISTS "FK_89b83af8a279e5106ea445ecdb0";
ALTER TABLE IF EXISTS ONLY public.registrations DROP CONSTRAINT IF EXISTS "FK_6aacc9b213fd8c881af6c738ecf";
ALTER TABLE IF EXISTS ONLY public.event_files DROP CONSTRAINT IF EXISTS "FK_69144a6d2a1779a34750105f364";
ALTER TABLE IF EXISTS ONLY public.event_files DROP CONSTRAINT IF EXISTS "FK_507bab283c7f5999aacff462a5c";
ALTER TABLE IF EXISTS ONLY public.events DROP CONSTRAINT IF EXISTS "FK_26e10dc1ae5cdd5a20279e08b4a";
ALTER TABLE IF EXISTS ONLY public.events DROP CONSTRAINT IF EXISTS "FK_14c9ce53a2c2a1c781b8390123e";
DROP INDEX IF EXISTS public.registrations_user_id_idx;
DROP INDEX IF EXISTS public.registrations_event_status_queue_idx;
DROP INDEX IF EXISTS public.events_venue_id_idx;
DROP INDEX IF EXISTS public.events_status_starts_at_idx;
DROP INDEX IF EXISTS public.events_organizer_id_idx;
DROP INDEX IF EXISTS public.event_files_event_id_idx;
ALTER TABLE IF EXISTS ONLY public.venues DROP CONSTRAINT IF EXISTS venues_pkey;
ALTER TABLE IF EXISTS ONLY public.users DROP CONSTRAINT IF EXISTS users_pkey;
ALTER TABLE IF EXISTS ONLY public.users DROP CONSTRAINT IF EXISTS users_email_uq;
ALTER TABLE IF EXISTS ONLY public.registrations DROP CONSTRAINT IF EXISTS registrations_pkey;
ALTER TABLE IF EXISTS ONLY public.registrations DROP CONSTRAINT IF EXISTS registrations_one_per_user_event;
ALTER TABLE IF EXISTS ONLY public.events DROP CONSTRAINT IF EXISTS events_pkey;
ALTER TABLE IF EXISTS ONLY public.event_files DROP CONSTRAINT IF EXISTS event_files_storage_key_uq;
ALTER TABLE IF EXISTS ONLY public.event_files DROP CONSTRAINT IF EXISTS event_files_pkey;
DROP TABLE IF EXISTS public.venues;
DROP TABLE IF EXISTS public.users;
DROP TABLE IF EXISTS public.registrations;
DROP TABLE IF EXISTS public.events;
DROP TABLE IF EXISTS public.event_files;
SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: event_files; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.event_files (
    id bigint NOT NULL,
    event_id bigint NOT NULL,
    uploaded_by bigint NOT NULL,
    storage_key text NOT NULL,
    original_name character varying(255) NOT NULL,
    mime_type character varying(100) NOT NULL,
    size_bytes integer NOT NULL,
    uploaded_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT event_files_mime_type_chk CHECK (((mime_type)::text = ANY ((ARRAY['image/jpeg'::character varying, 'image/png'::character varying, 'image/webp'::character varying])::text[]))),
    CONSTRAINT event_files_size_chk CHECK (((size_bytes > 0) AND (size_bytes <= 5242880)))
);


--
-- Name: event_files_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.event_files ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.event_files_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: events; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.events (
    id bigint NOT NULL,
    title character varying(200) NOT NULL,
    description text NOT NULL,
    starts_at timestamp with time zone NOT NULL,
    ends_at timestamp with time zone NOT NULL,
    participant_limit integer NOT NULL,
    status character varying(20) DEFAULT 'DRAFT'::character varying NOT NULL,
    venue_id bigint NOT NULL,
    organizer_id bigint NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT events_participant_limit_positive CHECK ((participant_limit > 0)),
    CONSTRAINT events_status_chk CHECK (((status)::text = ANY ((ARRAY['DRAFT'::character varying, 'PUBLISHED'::character varying, 'CANCELLED'::character varying, 'COMPLETED'::character varying])::text[]))),
    CONSTRAINT events_valid_time CHECK ((ends_at > starts_at))
);


--
-- Name: events_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.events ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.events_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: registrations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.registrations (
    id bigint NOT NULL,
    event_id bigint NOT NULL,
    user_id bigint NOT NULL,
    status character varying(20) NOT NULL,
    registered_at timestamp with time zone DEFAULT now() NOT NULL,
    status_updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT registrations_status_chk CHECK (((status)::text = ANY ((ARRAY['CONFIRMED'::character varying, 'WAITLISTED'::character varying, 'CANCELLED'::character varying])::text[])))
);


--
-- Name: registrations_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.registrations ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.registrations_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users (
    id bigint NOT NULL,
    email character varying(254) NOT NULL,
    password_hash text NOT NULL,
    full_name character varying(150) NOT NULL,
    role character varying(20) DEFAULT 'PARTICIPANT'::character varying NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT users_role_chk CHECK (((role)::text = ANY ((ARRAY['PARTICIPANT'::character varying, 'ORGANIZER'::character varying])::text[])))
);


--
-- Name: users_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.users ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.users_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: venues; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.venues (
    id bigint NOT NULL,
    name character varying(160) NOT NULL,
    address character varying(300) NOT NULL,
    capacity integer NOT NULL,
    description text,
    created_by bigint NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT venues_capacity_positive CHECK ((capacity > 0))
);


--
-- Name: venues_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.venues ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.venues_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Data for Name: event_files; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.event_files (id, event_id, uploaded_by, storage_key, original_name, mime_type, size_bytes, uploaded_at) FROM stdin;
\.


--
-- Data for Name: events; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.events (id, title, description, starts_at, ends_at, participant_limit, status, venue_id, organizer_id, created_at, updated_at) FROM stdin;
2	Лекция о городской архитектуре	Открытая лекция об истории городских пространств.	2026-12-26 14:17:07.073+08	2026-12-26 16:17:07.073+08	60	PUBLISHED	1	1	2026-12-19 14:17:07.190139+08	2026-12-19 14:17:07.190139+08
3	Мастер-класс по фотографии	Практическое занятие для начинающих фотографов.	2026-12-29 14:17:07.073+08	2026-12-29 17:17:07.073+08	25	PUBLISHED	2	2	2026-12-19 14:17:07.191209+08	2026-12-19 14:17:07.191209+08
4	Кинопоказ под открытым небом	Завершившееся мероприятие для демонстрации архива.	2026-12-17 14:17:07.073+08	2026-12-17 16:17:07.073+08	80	PUBLISHED	2	2	2026-12-19 14:17:07.192204+08	2026-12-19 14:17:07.192204+08
1	Вечер живой музыки	Демонстрационное мероприятие с заполненными местами и очередью ожидания.	2026-12-22 14:17:07.073+08	2026-12-22 17:17:07.073+08	50	PUBLISHED	1	1	2026-12-19 14:17:07.077027+08	2026-12-19 14:17:07.077027+08
\.


--
-- Data for Name: registrations; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.registrations (id, event_id, user_id, status, registered_at, status_updated_at) FROM stdin;
1	1	3	CONFIRMED	2026-12-19 13:17:07.073+08	2026-12-19 13:17:07.073+08
2	1	4	CONFIRMED	2026-12-19 13:17:08.073+08	2026-12-19 13:17:08.073+08
3	1	5	CONFIRMED	2026-12-19 13:17:09.073+08	2026-12-19 13:17:09.073+08
4	1	6	CONFIRMED	2026-12-19 13:17:10.073+08	2026-12-19 13:17:10.073+08
5	1	7	CONFIRMED	2026-12-19 13:17:11.073+08	2026-12-19 13:17:11.073+08
6	1	8	CONFIRMED	2026-12-19 13:17:12.073+08	2026-12-19 13:17:12.073+08
7	1	9	CONFIRMED	2026-12-19 13:17:13.073+08	2026-12-19 13:17:13.073+08
8	1	10	CONFIRMED	2026-12-19 13:17:14.073+08	2026-12-19 13:17:14.073+08
9	1	11	CONFIRMED	2026-12-19 13:17:15.073+08	2026-12-19 13:17:15.073+08
10	1	12	CONFIRMED	2026-12-19 13:17:16.073+08	2026-12-19 13:17:16.073+08
11	1	13	CONFIRMED	2026-12-19 13:17:17.073+08	2026-12-19 13:17:17.073+08
12	1	14	CONFIRMED	2026-12-19 13:17:18.073+08	2026-12-19 13:17:18.073+08
13	1	15	CONFIRMED	2026-12-19 13:17:19.073+08	2026-12-19 13:17:19.073+08
14	1	16	CONFIRMED	2026-12-19 13:17:20.073+08	2026-12-19 13:17:20.073+08
15	1	17	CONFIRMED	2026-12-19 13:17:21.073+08	2026-12-19 13:17:21.073+08
16	1	18	CONFIRMED	2026-12-19 13:17:22.073+08	2026-12-19 13:17:22.073+08
17	1	19	CONFIRMED	2026-12-19 13:17:23.073+08	2026-12-19 13:17:23.073+08
18	1	20	CONFIRMED	2026-12-19 13:17:24.073+08	2026-12-19 13:17:24.073+08
19	1	21	CONFIRMED	2026-12-19 13:17:25.073+08	2026-12-19 13:17:25.073+08
20	1	22	CONFIRMED	2026-12-19 13:17:26.073+08	2026-12-19 13:17:26.073+08
21	1	23	CONFIRMED	2026-12-19 13:17:27.073+08	2026-12-19 13:17:27.073+08
22	1	24	CONFIRMED	2026-12-19 13:17:28.073+08	2026-12-19 13:17:28.073+08
23	1	25	CONFIRMED	2026-12-19 13:17:29.073+08	2026-12-19 13:17:29.073+08
24	1	26	CONFIRMED	2026-12-19 13:17:30.073+08	2026-12-19 13:17:30.073+08
25	1	27	CONFIRMED	2026-12-19 13:17:31.073+08	2026-12-19 13:17:31.073+08
26	1	28	CONFIRMED	2026-12-19 13:17:32.073+08	2026-12-19 13:17:32.073+08
27	1	29	CONFIRMED	2026-12-19 13:17:33.073+08	2026-12-19 13:17:33.073+08
28	1	30	CONFIRMED	2026-12-19 13:17:34.073+08	2026-12-19 13:17:34.073+08
29	1	31	CONFIRMED	2026-12-19 13:17:35.073+08	2026-12-19 13:17:35.073+08
30	1	32	CONFIRMED	2026-12-19 13:17:36.073+08	2026-12-19 13:17:36.073+08
31	1	33	CONFIRMED	2026-12-19 13:17:37.073+08	2026-12-19 13:17:37.073+08
32	1	34	CONFIRMED	2026-12-19 13:17:38.073+08	2026-12-19 13:17:38.073+08
33	1	35	CONFIRMED	2026-12-19 13:17:39.073+08	2026-12-19 13:17:39.073+08
34	1	36	CONFIRMED	2026-12-19 13:17:40.073+08	2026-12-19 13:17:40.073+08
35	1	37	CONFIRMED	2026-12-19 13:17:41.073+08	2026-12-19 13:17:41.073+08
36	1	38	CONFIRMED	2026-12-19 13:17:42.073+08	2026-12-19 13:17:42.073+08
37	1	39	CONFIRMED	2026-12-19 13:17:43.073+08	2026-12-19 13:17:43.073+08
38	1	40	CONFIRMED	2026-12-19 13:17:44.073+08	2026-12-19 13:17:44.073+08
39	1	41	CONFIRMED	2026-12-19 13:17:45.073+08	2026-12-19 13:17:45.073+08
40	1	42	CONFIRMED	2026-12-19 13:17:46.073+08	2026-12-19 13:17:46.073+08
41	1	43	CONFIRMED	2026-12-19 13:17:47.073+08	2026-12-19 13:17:47.073+08
42	1	44	CONFIRMED	2026-12-19 13:17:48.073+08	2026-12-19 13:17:48.073+08
43	1	45	CONFIRMED	2026-12-19 13:17:49.073+08	2026-12-19 13:17:49.073+08
44	1	46	CONFIRMED	2026-12-19 13:17:50.073+08	2026-12-19 13:17:50.073+08
45	1	47	CONFIRMED	2026-12-19 13:17:51.073+08	2026-12-19 13:17:51.073+08
46	1	48	CONFIRMED	2026-12-19 13:17:52.073+08	2026-12-19 13:17:52.073+08
47	1	49	CONFIRMED	2026-12-19 13:17:53.073+08	2026-12-19 13:17:53.073+08
48	1	50	CONFIRMED	2026-12-19 13:17:54.073+08	2026-12-19 13:17:54.073+08
49	1	51	CONFIRMED	2026-12-19 13:17:55.073+08	2026-12-19 13:17:55.073+08
50	1	52	CONFIRMED	2026-12-19 13:17:56.073+08	2026-12-19 13:17:56.073+08
51	1	53	WAITLISTED	2026-12-19 13:17:57.073+08	2026-12-19 13:17:57.073+08
52	1	54	WAITLISTED	2026-12-19 13:17:58.073+08	2026-12-19 13:17:58.073+08
53	1	55	WAITLISTED	2026-12-19 13:17:59.073+08	2026-12-19 13:17:59.073+08
\.


--
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.users (id, email, password_hash, full_name, role, created_at) FROM stdin;
1	organizer@afisha.local	$2b$12$FcpHyMa3IwQI0W9YTSg91.6fg.Z.riO0T02n6YGMLoMYYY05gZj.C	Демо Организатор	ORGANIZER	2026-12-19 14:17:07.062223+08
2	organizer2@afisha.local	$2b$12$PWW027Ch11DB4pa1Rj1O5.V5RUiJwFNoDP7OTD9dHPb7iOYD4Yo72	Второй Организатор	ORGANIZER	2026-12-19 14:17:07.067174+08
3	participant@afisha.local	$2b$12$RkRZ8z.MuQE1FRzaySc0cub9zc5se9ArB7ZO8r0O43gsUtpVRmQt.	Демо Посетитель	PARTICIPANT	2026-12-19 14:17:07.068545+08
4	visitor001@example.test	$2b$12$Lmvh.C.B7zT6acV7CUyRfurCwH1P7GLZUSeWhy88DHQLlaJGA/Zs.	Посетитель 001	PARTICIPANT	2026-12-19 14:17:07.079217+08
5	visitor002@example.test	$2b$12$Lmvh.C.B7zT6acV7CUyRfurCwH1P7GLZUSeWhy88DHQLlaJGA/Zs.	Посетитель 002	PARTICIPANT	2026-12-19 14:17:07.080326+08
6	visitor003@example.test	$2b$12$Lmvh.C.B7zT6acV7CUyRfurCwH1P7GLZUSeWhy88DHQLlaJGA/Zs.	Посетитель 003	PARTICIPANT	2026-12-19 14:17:07.081358+08
7	visitor004@example.test	$2b$12$Lmvh.C.B7zT6acV7CUyRfurCwH1P7GLZUSeWhy88DHQLlaJGA/Zs.	Посетитель 004	PARTICIPANT	2026-12-19 14:17:07.082454+08
8	visitor005@example.test	$2b$12$Lmvh.C.B7zT6acV7CUyRfurCwH1P7GLZUSeWhy88DHQLlaJGA/Zs.	Посетитель 005	PARTICIPANT	2026-12-19 14:17:07.083788+08
9	visitor006@example.test	$2b$12$Lmvh.C.B7zT6acV7CUyRfurCwH1P7GLZUSeWhy88DHQLlaJGA/Zs.	Посетитель 006	PARTICIPANT	2026-12-19 14:17:07.084599+08
10	visitor007@example.test	$2b$12$Lmvh.C.B7zT6acV7CUyRfurCwH1P7GLZUSeWhy88DHQLlaJGA/Zs.	Посетитель 007	PARTICIPANT	2026-12-19 14:17:07.085479+08
11	visitor008@example.test	$2b$12$Lmvh.C.B7zT6acV7CUyRfurCwH1P7GLZUSeWhy88DHQLlaJGA/Zs.	Посетитель 008	PARTICIPANT	2026-12-19 14:17:07.086291+08
12	visitor009@example.test	$2b$12$Lmvh.C.B7zT6acV7CUyRfurCwH1P7GLZUSeWhy88DHQLlaJGA/Zs.	Посетитель 009	PARTICIPANT	2026-12-19 14:17:07.087202+08
13	visitor010@example.test	$2b$12$Lmvh.C.B7zT6acV7CUyRfurCwH1P7GLZUSeWhy88DHQLlaJGA/Zs.	Посетитель 010	PARTICIPANT	2026-12-19 14:17:07.088213+08
14	visitor011@example.test	$2b$12$Lmvh.C.B7zT6acV7CUyRfurCwH1P7GLZUSeWhy88DHQLlaJGA/Zs.	Посетитель 011	PARTICIPANT	2026-12-19 14:17:07.089115+08
15	visitor012@example.test	$2b$12$Lmvh.C.B7zT6acV7CUyRfurCwH1P7GLZUSeWhy88DHQLlaJGA/Zs.	Посетитель 012	PARTICIPANT	2026-12-19 14:17:07.090006+08
16	visitor013@example.test	$2b$12$Lmvh.C.B7zT6acV7CUyRfurCwH1P7GLZUSeWhy88DHQLlaJGA/Zs.	Посетитель 013	PARTICIPANT	2026-12-19 14:17:07.091327+08
17	visitor014@example.test	$2b$12$Lmvh.C.B7zT6acV7CUyRfurCwH1P7GLZUSeWhy88DHQLlaJGA/Zs.	Посетитель 014	PARTICIPANT	2026-12-19 14:17:07.092349+08
18	visitor015@example.test	$2b$12$Lmvh.C.B7zT6acV7CUyRfurCwH1P7GLZUSeWhy88DHQLlaJGA/Zs.	Посетитель 015	PARTICIPANT	2026-12-19 14:17:07.093281+08
19	visitor016@example.test	$2b$12$Lmvh.C.B7zT6acV7CUyRfurCwH1P7GLZUSeWhy88DHQLlaJGA/Zs.	Посетитель 016	PARTICIPANT	2026-12-19 14:17:07.094104+08
20	visitor017@example.test	$2b$12$Lmvh.C.B7zT6acV7CUyRfurCwH1P7GLZUSeWhy88DHQLlaJGA/Zs.	Посетитель 017	PARTICIPANT	2026-12-19 14:17:07.094999+08
21	visitor018@example.test	$2b$12$Lmvh.C.B7zT6acV7CUyRfurCwH1P7GLZUSeWhy88DHQLlaJGA/Zs.	Посетитель 018	PARTICIPANT	2026-12-19 14:17:07.095949+08
22	visitor019@example.test	$2b$12$Lmvh.C.B7zT6acV7CUyRfurCwH1P7GLZUSeWhy88DHQLlaJGA/Zs.	Посетитель 019	PARTICIPANT	2026-12-19 14:17:07.096714+08
23	visitor020@example.test	$2b$12$Lmvh.C.B7zT6acV7CUyRfurCwH1P7GLZUSeWhy88DHQLlaJGA/Zs.	Посетитель 020	PARTICIPANT	2026-12-19 14:17:07.097589+08
24	visitor021@example.test	$2b$12$Lmvh.C.B7zT6acV7CUyRfurCwH1P7GLZUSeWhy88DHQLlaJGA/Zs.	Посетитель 021	PARTICIPANT	2026-12-19 14:17:07.098382+08
25	visitor022@example.test	$2b$12$Lmvh.C.B7zT6acV7CUyRfurCwH1P7GLZUSeWhy88DHQLlaJGA/Zs.	Посетитель 022	PARTICIPANT	2026-12-19 14:17:07.099173+08
26	visitor023@example.test	$2b$12$Lmvh.C.B7zT6acV7CUyRfurCwH1P7GLZUSeWhy88DHQLlaJGA/Zs.	Посетитель 023	PARTICIPANT	2026-12-19 14:17:07.10011+08
27	visitor024@example.test	$2b$12$Lmvh.C.B7zT6acV7CUyRfurCwH1P7GLZUSeWhy88DHQLlaJGA/Zs.	Посетитель 024	PARTICIPANT	2026-12-19 14:17:07.100946+08
28	visitor025@example.test	$2b$12$Lmvh.C.B7zT6acV7CUyRfurCwH1P7GLZUSeWhy88DHQLlaJGA/Zs.	Посетитель 025	PARTICIPANT	2026-12-19 14:17:07.10172+08
29	visitor026@example.test	$2b$12$Lmvh.C.B7zT6acV7CUyRfurCwH1P7GLZUSeWhy88DHQLlaJGA/Zs.	Посетитель 026	PARTICIPANT	2026-12-19 14:17:07.102622+08
30	visitor027@example.test	$2b$12$Lmvh.C.B7zT6acV7CUyRfurCwH1P7GLZUSeWhy88DHQLlaJGA/Zs.	Посетитель 027	PARTICIPANT	2026-12-19 14:17:07.103713+08
31	visitor028@example.test	$2b$12$Lmvh.C.B7zT6acV7CUyRfurCwH1P7GLZUSeWhy88DHQLlaJGA/Zs.	Посетитель 028	PARTICIPANT	2026-12-19 14:17:07.104634+08
32	visitor029@example.test	$2b$12$Lmvh.C.B7zT6acV7CUyRfurCwH1P7GLZUSeWhy88DHQLlaJGA/Zs.	Посетитель 029	PARTICIPANT	2026-12-19 14:17:07.105539+08
33	visitor030@example.test	$2b$12$Lmvh.C.B7zT6acV7CUyRfurCwH1P7GLZUSeWhy88DHQLlaJGA/Zs.	Посетитель 030	PARTICIPANT	2026-12-19 14:17:07.106434+08
34	visitor031@example.test	$2b$12$Lmvh.C.B7zT6acV7CUyRfurCwH1P7GLZUSeWhy88DHQLlaJGA/Zs.	Посетитель 031	PARTICIPANT	2026-12-19 14:17:07.107601+08
35	visitor032@example.test	$2b$12$Lmvh.C.B7zT6acV7CUyRfurCwH1P7GLZUSeWhy88DHQLlaJGA/Zs.	Посетитель 032	PARTICIPANT	2026-12-19 14:17:07.10896+08
36	visitor033@example.test	$2b$12$Lmvh.C.B7zT6acV7CUyRfurCwH1P7GLZUSeWhy88DHQLlaJGA/Zs.	Посетитель 033	PARTICIPANT	2026-12-19 14:17:07.109961+08
37	visitor034@example.test	$2b$12$Lmvh.C.B7zT6acV7CUyRfurCwH1P7GLZUSeWhy88DHQLlaJGA/Zs.	Посетитель 034	PARTICIPANT	2026-12-19 14:17:07.110882+08
38	visitor035@example.test	$2b$12$Lmvh.C.B7zT6acV7CUyRfurCwH1P7GLZUSeWhy88DHQLlaJGA/Zs.	Посетитель 035	PARTICIPANT	2026-12-19 14:17:07.111983+08
39	visitor036@example.test	$2b$12$Lmvh.C.B7zT6acV7CUyRfurCwH1P7GLZUSeWhy88DHQLlaJGA/Zs.	Посетитель 036	PARTICIPANT	2026-12-19 14:17:07.112972+08
40	visitor037@example.test	$2b$12$Lmvh.C.B7zT6acV7CUyRfurCwH1P7GLZUSeWhy88DHQLlaJGA/Zs.	Посетитель 037	PARTICIPANT	2026-12-19 14:17:07.113929+08
41	visitor038@example.test	$2b$12$Lmvh.C.B7zT6acV7CUyRfurCwH1P7GLZUSeWhy88DHQLlaJGA/Zs.	Посетитель 038	PARTICIPANT	2026-12-19 14:17:07.114727+08
42	visitor039@example.test	$2b$12$Lmvh.C.B7zT6acV7CUyRfurCwH1P7GLZUSeWhy88DHQLlaJGA/Zs.	Посетитель 039	PARTICIPANT	2026-12-19 14:17:07.115518+08
43	visitor040@example.test	$2b$12$Lmvh.C.B7zT6acV7CUyRfurCwH1P7GLZUSeWhy88DHQLlaJGA/Zs.	Посетитель 040	PARTICIPANT	2026-12-19 14:17:07.116458+08
44	visitor041@example.test	$2b$12$Lmvh.C.B7zT6acV7CUyRfurCwH1P7GLZUSeWhy88DHQLlaJGA/Zs.	Посетитель 041	PARTICIPANT	2026-12-19 14:17:07.117323+08
45	visitor042@example.test	$2b$12$Lmvh.C.B7zT6acV7CUyRfurCwH1P7GLZUSeWhy88DHQLlaJGA/Zs.	Посетитель 042	PARTICIPANT	2026-12-19 14:17:07.118133+08
46	visitor043@example.test	$2b$12$Lmvh.C.B7zT6acV7CUyRfurCwH1P7GLZUSeWhy88DHQLlaJGA/Zs.	Посетитель 043	PARTICIPANT	2026-12-19 14:17:07.118905+08
47	visitor044@example.test	$2b$12$Lmvh.C.B7zT6acV7CUyRfurCwH1P7GLZUSeWhy88DHQLlaJGA/Zs.	Посетитель 044	PARTICIPANT	2026-12-19 14:17:07.119656+08
48	visitor045@example.test	$2b$12$Lmvh.C.B7zT6acV7CUyRfurCwH1P7GLZUSeWhy88DHQLlaJGA/Zs.	Посетитель 045	PARTICIPANT	2026-12-19 14:17:07.120594+08
49	visitor046@example.test	$2b$12$Lmvh.C.B7zT6acV7CUyRfurCwH1P7GLZUSeWhy88DHQLlaJGA/Zs.	Посетитель 046	PARTICIPANT	2026-12-19 14:17:07.122343+08
50	visitor047@example.test	$2b$12$Lmvh.C.B7zT6acV7CUyRfurCwH1P7GLZUSeWhy88DHQLlaJGA/Zs.	Посетитель 047	PARTICIPANT	2026-12-19 14:17:07.123136+08
51	visitor048@example.test	$2b$12$Lmvh.C.B7zT6acV7CUyRfurCwH1P7GLZUSeWhy88DHQLlaJGA/Zs.	Посетитель 048	PARTICIPANT	2026-12-19 14:17:07.12399+08
52	visitor049@example.test	$2b$12$Lmvh.C.B7zT6acV7CUyRfurCwH1P7GLZUSeWhy88DHQLlaJGA/Zs.	Посетитель 049	PARTICIPANT	2026-12-19 14:17:07.125217+08
53	waiting001@example.test	$2b$12$Lmvh.C.B7zT6acV7CUyRfurCwH1P7GLZUSeWhy88DHQLlaJGA/Zs.	Ожидающий посетитель 001	PARTICIPANT	2026-12-19 14:17:07.1265+08
54	waiting002@example.test	$2b$12$Lmvh.C.B7zT6acV7CUyRfurCwH1P7GLZUSeWhy88DHQLlaJGA/Zs.	Ожидающий посетитель 002	PARTICIPANT	2026-12-19 14:17:07.127333+08
55	waiting003@example.test	$2b$12$Lmvh.C.B7zT6acV7CUyRfurCwH1P7GLZUSeWhy88DHQLlaJGA/Zs.	Ожидающий посетитель 003	PARTICIPANT	2026-12-19 14:17:07.128128+08
\.


--
-- Data for Name: venues; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.venues (id, name, address, capacity, description, created_by, created_at) FROM stdin;
1	Городской концертный зал	ул. Центральная, 10	120	Демонстрационная площадка для курсового проекта.	1	2026-12-19 14:17:07.071698+08
2	Культурный центр «Смена»	ул. Парковая, 7	100	Демонстрационная площадка для курсового проекта.	2	2026-12-19 14:17:07.073645+08
\.


--
-- Name: event_files_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.event_files_id_seq', 1, false);


--
-- Name: events_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.events_id_seq', 4, true);


--
-- Name: registrations_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.registrations_id_seq', 53, true);


--
-- Name: users_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.users_id_seq', 55, true);


--
-- Name: venues_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.venues_id_seq', 2, true);


--
-- Name: event_files event_files_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.event_files
    ADD CONSTRAINT event_files_pkey PRIMARY KEY (id);


--
-- Name: event_files event_files_storage_key_uq; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.event_files
    ADD CONSTRAINT event_files_storage_key_uq UNIQUE (storage_key);


--
-- Name: events events_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.events
    ADD CONSTRAINT events_pkey PRIMARY KEY (id);


--
-- Name: registrations registrations_one_per_user_event; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.registrations
    ADD CONSTRAINT registrations_one_per_user_event UNIQUE (event_id, user_id);


--
-- Name: registrations registrations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.registrations
    ADD CONSTRAINT registrations_pkey PRIMARY KEY (id);


--
-- Name: users users_email_uq; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_uq UNIQUE (email);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: venues venues_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.venues
    ADD CONSTRAINT venues_pkey PRIMARY KEY (id);


--
-- Name: event_files_event_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX event_files_event_id_idx ON public.event_files USING btree (event_id);


--
-- Name: events_organizer_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX events_organizer_id_idx ON public.events USING btree (organizer_id);


--
-- Name: events_status_starts_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX events_status_starts_at_idx ON public.events USING btree (status, starts_at);


--
-- Name: events_venue_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX events_venue_id_idx ON public.events USING btree (venue_id);


--
-- Name: registrations_event_status_queue_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX registrations_event_status_queue_idx ON public.registrations USING btree (event_id, status, registered_at, id);


--
-- Name: registrations_user_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX registrations_user_id_idx ON public.registrations USING btree (user_id);


--
-- Name: events FK_14c9ce53a2c2a1c781b8390123e; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.events
    ADD CONSTRAINT "FK_14c9ce53a2c2a1c781b8390123e" FOREIGN KEY (organizer_id) REFERENCES public.users(id) ON DELETE RESTRICT;


--
-- Name: events FK_26e10dc1ae5cdd5a20279e08b4a; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.events
    ADD CONSTRAINT "FK_26e10dc1ae5cdd5a20279e08b4a" FOREIGN KEY (venue_id) REFERENCES public.venues(id) ON DELETE RESTRICT;


--
-- Name: event_files FK_507bab283c7f5999aacff462a5c; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.event_files
    ADD CONSTRAINT "FK_507bab283c7f5999aacff462a5c" FOREIGN KEY (event_id) REFERENCES public.events(id) ON DELETE CASCADE;


--
-- Name: event_files FK_69144a6d2a1779a34750105f364; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.event_files
    ADD CONSTRAINT "FK_69144a6d2a1779a34750105f364" FOREIGN KEY (uploaded_by) REFERENCES public.users(id) ON DELETE RESTRICT;


--
-- Name: registrations FK_6aacc9b213fd8c881af6c738ecf; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.registrations
    ADD CONSTRAINT "FK_6aacc9b213fd8c881af6c738ecf" FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE RESTRICT;


--
-- Name: venues FK_89b83af8a279e5106ea445ecdb0; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.venues
    ADD CONSTRAINT "FK_89b83af8a279e5106ea445ecdb0" FOREIGN KEY (created_by) REFERENCES public.users(id) ON DELETE RESTRICT;


--
-- Name: registrations FK_c082d66f7080c743a96c1e91807; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.registrations
    ADD CONSTRAINT "FK_c082d66f7080c743a96c1e91807" FOREIGN KEY (event_id) REFERENCES public.events(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--

\unrestrict 5FV7QCWCNEStXDDDaOGLqknwPyy3BZ46WCdoDlD0B97iPoqBHOjO94Itpq5H9aB

