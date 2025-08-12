--
-- PostgreSQL database dump
--

-- Dumped from database version 17.5
-- Dumped by pg_dump version 17.5

-- Started on 2025-08-12 11:07:22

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

--
-- TOC entry 238 (class 1255 OID 16389)
-- Name: create_comment(integer, integer, text); Type: PROCEDURE; Schema: public; Owner: -
--

CREATE PROCEDURE public.create_comment(IN p_member_id integer, IN p_review_id integer, IN p_comment_text text)
    LANGUAGE plpgsql
    AS $$
BEGIN 
	IF EXISTS(
		SELECT * FROM comment
		WHERE member_id = p_member_id AND review_id = p_review_id
	)THEN
		RAISE EXCEPTION 'You have already commented on this review';
	END IF;

	INSERT INTO comment (member_id,review_id,comment_text,created_at)
	VALUES(p_member_id,p_review_id,p_comment_text,NOW());
END;
$$;


--
-- TOC entry 239 (class 1255 OID 16390)
-- Name: create_review(integer, integer, integer, text); Type: PROCEDURE; Schema: public; Owner: -
--

CREATE PROCEDURE public.create_review(IN p_member_id integer, IN p_product_id integer, IN p_rating integer, IN p_review_text text)
    LANGUAGE plpgsql
    AS $$
BEGIN
    IF p_rating < 1 OR p_rating > 5 THEN
        RAISE EXCEPTION 'Rating must be between 1 and 5';
    END IF;

    IF EXISTS (
        SELECT 1 FROM review 
        WHERE member_id = p_member_id AND product_id = p_product_id
    ) THEN
        RAISE EXCEPTION 'You have already reviewed this product';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM sale_order so
        JOIN sale_order_item soi ON so.id = soi.sale_order_id
        WHERE so.member_id = p_member_id
          AND soi.product_id = p_product_id
          AND so.status = 'COMPLETED'
    ) THEN
        RAISE EXCEPTION 'You can only review products from completed orders';
    END IF;

    INSERT INTO review(member_id, product_id, rating, review_text, created_at, updated_at)
    VALUES (p_member_id, p_product_id, p_rating, p_review_text, NOW(), NOW());
END;
$$;


--
-- TOC entry 240 (class 1255 OID 16391)
-- Name: delete_comment(integer, integer); Type: PROCEDURE; Schema: public; Owner: -
--

CREATE PROCEDURE public.delete_comment(IN p_member_id integer, IN p_comment_id integer)
    LANGUAGE plpgsql
    AS $$
BEGIN
    DELETE FROM comment
    WHERE id = p_comment_id AND member_id = p_member_id;
END;
$$;


--
-- TOC entry 241 (class 1255 OID 16392)
-- Name: delete_review(integer, integer); Type: PROCEDURE; Schema: public; Owner: -
--

CREATE PROCEDURE public.delete_review(IN p_member_id integer, IN p_review_id integer)
    LANGUAGE plpgsql
    AS $$
BEGIN
    DELETE FROM review 
    WHERE member_id = p_member_id AND id = p_review_id;
END;
$$;


--
-- TOC entry 242 (class 1255 OID 16393)
-- Name: get_comments(integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.get_comments(p_review_id integer) RETURNS TABLE(comment_id integer, member_id integer, username character varying, comment_text text, created_at timestamp without time zone)
    LANGUAGE plpgsql
    AS $$
BEGIN
    RETURN QUERY
    SELECT
        c.id,
        c.member_id,
        m.username,
        c.comment_text,
        c.created_at
    FROM comment c
    JOIN member m ON m.id = c.member_id
    WHERE c.review_id = p_review_id
    ORDER BY c.created_at DESC;
END;
$$;


--
-- TOC entry 243 (class 1255 OID 16394)
-- Name: get_popular_categories(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.get_popular_categories() RETURNS TABLE(category text, total_quantity integer)
    LANGUAGE plpgsql
    AS $$
BEGIN
    RETURN QUERY
    SELECT
        p.product_type::TEXT AS category,
        SUM(soi.quantity)::INT AS total_quantity
    FROM product p
    JOIN sale_order_item soi ON soi.product_id = p.id
    GROUP BY category
    ORDER BY total_quantity DESC;
END;
$$;


--
-- TOC entry 244 (class 1255 OID 16395)
-- Name: get_reviews(integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.get_reviews(p_member_id integer) RETURNS TABLE(id integer, productname character varying, rating integer, reviewtext text, lastupdateddate timestamp without time zone)
    LANGUAGE plpgsql
    AS $$
BEGIN
	RETURN QUERY
	SELECT r.id,p.name AS productName,r.rating,r.review_text AS reviewText, r.updated_at AS lastUpdatedDate 
	FROM review r
	JOIN product p ON r.product_id = p.id
	WHERE r.member_id = p_member_id
	ORDER BY r.updated_at DESC;
END; $$;


--
-- TOC entry 245 (class 1255 OID 16396)
-- Name: get_reviews_by_product(integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.get_reviews_by_product(p_product_id integer) RETURNS TABLE(review_id integer, member_id integer, username character varying, rating integer, reviewtext text, lastupdateddate timestamp without time zone)
    LANGUAGE plpgsql
    AS $$
BEGIN
    RETURN QUERY
    SELECT
        r.id,
        r.member_id,
        m.username,
        r.rating,
        r.review_text AS reviewText,
        r.updated_at AS lastUpdatedDate
    FROM review r
    JOIN member m ON m.id = r.member_id
    WHERE r.product_id = p_product_id
    ORDER BY r.updated_at DESC;
END;
$$;


--
-- TOC entry 258 (class 1255 OID 16397)
-- Name: get_sale_order_summary(text, numeric, numeric, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.get_sale_order_summary(p_gender text DEFAULT NULL::text, p_min_total_spending numeric DEFAULT NULL::numeric, p_min_member_total_spending numeric DEFAULT NULL::numeric, p_sort_by text DEFAULT 'total_spending'::text, p_sort_order text DEFAULT 'DESC'::text) RETURNS TABLE(age_group text, total_spending numeric, num_members integer)
    LANGUAGE plpgsql
    AS $$
BEGIN
    RETURN QUERY
    WITH member_spending AS (
        SELECT
            m.id AS member_id,
            CASE 
                WHEN EXTRACT(YEAR FROM AGE(m.dob)) < 20 THEN 'Teen'
                WHEN EXTRACT(YEAR FROM AGE(m.dob)) BETWEEN 20 AND 29 THEN '18-29'
                WHEN EXTRACT(YEAR FROM AGE(m.dob)) BETWEEN 30 AND 39 THEN '30-39'
                WHEN EXTRACT(YEAR FROM AGE(m.dob)) BETWEEN 40 AND 49 THEN '40-49'
                ELSE '50+'
            END AS age_group,
            SUM(soi.quantity * p.unit_price) AS member_total_spent
        FROM member m
        JOIN sale_order o ON o.member_id = m.id
        JOIN sale_order_item soi ON o.id = soi.sale_order_id
        JOIN product p ON soi.product_id = p.id
        WHERE (p_gender IS NULL OR m.gender = p_gender)
        GROUP BY m.id, age_group
        HAVING (p_min_member_total_spending IS NULL OR SUM(soi.quantity * p.unit_price) >= p_min_member_total_spending)
    )
    SELECT
        ms.age_group,
        SUM(ms.member_total_spent) AS total_spending,
        COUNT(*)::integer AS num_members
    FROM member_spending ms
    GROUP BY ms.age_group
    HAVING (p_min_total_spending IS NULL OR SUM(ms.member_total_spent) >= p_min_total_spending)
    ORDER BY
        CASE WHEN p_sort_by = 'total_spending' AND p_sort_order = 'DESC' THEN SUM(ms.member_total_spent) END DESC,
        CASE WHEN p_sort_by = 'total_spending' AND p_sort_order = 'ASC' THEN SUM(ms.member_total_spent) END ASC,
        CASE WHEN p_sort_by = 'num_members' AND p_sort_order = 'DESC' THEN COUNT(*) END DESC,
        CASE WHEN p_sort_by = 'num_members' AND p_sort_order = 'ASC' THEN COUNT(*) END ASC;
END;
$$;


--
-- TOC entry 259 (class 1255 OID 16398)
-- Name: get_top_selling_products(integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.get_top_selling_products(limit_count integer) RETURNS TABLE(product_name text, total_quantity integer)
    LANGUAGE plpgsql
    AS $$
BEGIN
    RETURN QUERY
    SELECT 
        p.name::text,
        SUM(soi.quantity)::INT AS total_quantity
    FROM product p
    JOIN sale_order_item soi ON soi.product_id = p.id
    GROUP BY p.name
    ORDER BY total_quantity DESC
    LIMIT limit_count;
END;
$$;


--
-- TOC entry 246 (class 1255 OID 17524)
-- Name: place_orders(integer); Type: PROCEDURE; Schema: public; Owner: -
--

CREATE PROCEDURE public.place_orders(IN p_member_id integer)
    LANGUAGE plpgsql
    AS $$
DECLARE
    cart_rec RECORD;
    new_order_id INT;
    items_ordered INT := 0;
    v_cart_id INT;  
BEGIN
   
    SELECT id INTO v_cart_id FROM cart WHERE "memberId" = p_member_id;
    IF v_cart_id IS NULL THEN
        RAISE NOTICE 'No cart found for member_id %', p_member_id;
        RETURN;
    END IF;
    
  
    INSERT INTO sale_order(member_id, order_datetime, status)
    VALUES (p_member_id, CURRENT_TIMESTAMP, 'PACKING')
    RETURNING id INTO new_order_id;
    
    FOR cart_rec IN
        SELECT ci.product_id, ci.quantity, p.stock_quantity
        FROM "cartItem" ci
        JOIN product p ON ci.product_id = p.id
        WHERE ci.cart_id = v_cart_id
    LOOP
        BEGIN
            IF cart_rec.stock_quantity >= cart_rec.quantity THEN
                
                UPDATE product
                SET stock_quantity = stock_quantity - cart_rec.quantity
                WHERE id = cart_rec.product_id;
                
                INSERT INTO sale_order_item(sale_order_id, product_id, quantity)
                VALUES (new_order_id, cart_rec.product_id, cart_rec.quantity);
                
                DELETE FROM "cartItem" ci
                WHERE ci.cart_id = v_cart_id AND ci.product_id = cart_rec.product_id;
                
                items_ordered := items_ordered + 1;
            ELSE
                RAISE NOTICE 'Not enough stock for product_id % - skipping', cart_rec.product_id;
            END IF;
        EXCEPTION WHEN OTHERS THEN
            RAISE NOTICE 'Error processing product_id % - skipping', cart_rec.product_id;
        END;
    END LOOP;
    
    IF items_ordered = 0 THEN
        DELETE FROM sale_order WHERE id = new_order_id;
        RAISE NOTICE 'No items were ordered due to insufficient stock.';
    ELSE
        RAISE NOTICE 'Order % placed with % item(s).', new_order_id, items_ordered;
    END IF;
END;
$$;


--
-- TOC entry 260 (class 1255 OID 16399)
-- Name: update_review(integer, integer, integer, text); Type: PROCEDURE; Schema: public; Owner: -
--

CREATE PROCEDURE public.update_review(IN p_member_id integer, IN p_review_id integer, IN p_rating integer, IN p_review_text text)
    LANGUAGE plpgsql
    AS $$
BEGIN
	IF p_rating < 1 OR p_rating > 5 THEN
		RAISE EXCEPTION 'Rating must be between 1 and 5';
	END IF;

	UPDATE review 
	SET rating = p_rating,
		review_text = p_review_text,
		updated_at = NOW()
	WHERE id = p_review_id AND member_id = p_member_id;
END;
$$;


--
-- TOC entry 231 (class 1259 OID 16506)
-- Name: _prisma_migrations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public._prisma_migrations (
    id character varying(36) NOT NULL,
    checksum character varying(64) NOT NULL,
    finished_at timestamp with time zone,
    migration_name character varying(255) NOT NULL,
    logs text,
    rolled_back_at timestamp with time zone,
    started_at timestamp with time zone DEFAULT now() NOT NULL,
    applied_steps_count integer DEFAULT 0 NOT NULL
);


--
-- TOC entry 233 (class 1259 OID 16936)
-- Name: cart; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.cart (
    id integer NOT NULL,
    "memberId" integer NOT NULL
);


--
-- TOC entry 235 (class 1259 OID 16943)
-- Name: cartItem; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."cartItem" (
    id integer NOT NULL,
    cart_id integer NOT NULL,
    product_id integer NOT NULL,
    quantity integer NOT NULL
);


--
-- TOC entry 234 (class 1259 OID 16942)
-- Name: cartItem_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public."cartItem_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- TOC entry 4964 (class 0 OID 0)
-- Dependencies: 234
-- Name: cartItem_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public."cartItem_id_seq" OWNED BY public."cartItem".id;


--
-- TOC entry 232 (class 1259 OID 16935)
-- Name: cart_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.cart_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- TOC entry 4965 (class 0 OID 0)
-- Dependencies: 232
-- Name: cart_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.cart_id_seq OWNED BY public.cart.id;


--
-- TOC entry 217 (class 1259 OID 16400)
-- Name: comment; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.comment (
    id integer NOT NULL,
    review_id integer NOT NULL,
    member_id integer NOT NULL,
    comment_text text NOT NULL,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- TOC entry 218 (class 1259 OID 16406)
-- Name: comments_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.comments_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- TOC entry 4966 (class 0 OID 0)
-- Dependencies: 218
-- Name: comments_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.comments_id_seq OWNED BY public.comment.id;


--
-- TOC entry 219 (class 1259 OID 16407)
-- Name: member; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.member (
    id integer NOT NULL,
    username character varying(50) NOT NULL,
    email character varying(50) NOT NULL,
    dob date NOT NULL,
    password character varying(255) NOT NULL,
    role integer NOT NULL,
    gender character(1) NOT NULL
);


--
-- TOC entry 220 (class 1259 OID 16410)
-- Name: member_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.member_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- TOC entry 4967 (class 0 OID 0)
-- Dependencies: 220
-- Name: member_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.member_id_seq OWNED BY public.member.id;


--
-- TOC entry 221 (class 1259 OID 16411)
-- Name: member_role; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.member_role (
    id integer NOT NULL,
    name character varying(25)
);


--
-- TOC entry 222 (class 1259 OID 16414)
-- Name: member_role_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.member_role_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- TOC entry 4968 (class 0 OID 0)
-- Dependencies: 222
-- Name: member_role_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.member_role_id_seq OWNED BY public.member_role.id;


--
-- TOC entry 223 (class 1259 OID 16415)
-- Name: product; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.product (
    id integer NOT NULL,
    name character varying(255),
    description text,
    unit_price numeric NOT NULL,
    stock_quantity numeric DEFAULT 0 NOT NULL,
    country character varying(100),
    product_type character varying(50),
    image_url character varying(255) DEFAULT '/images/product.png'::character varying,
    manufactured_on timestamp without time zone
);


--
-- TOC entry 237 (class 1259 OID 17511)
-- Name: product_discount; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.product_discount (
    id integer NOT NULL,
    "productId" integer,
    type text NOT NULL,
    threshold double precision NOT NULL,
    "discountRate" double precision NOT NULL
);


--
-- TOC entry 236 (class 1259 OID 17510)
-- Name: product_discount_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.product_discount_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- TOC entry 4969 (class 0 OID 0)
-- Dependencies: 236
-- Name: product_discount_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.product_discount_id_seq OWNED BY public.product_discount.id;


--
-- TOC entry 224 (class 1259 OID 16422)
-- Name: product_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.product_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- TOC entry 4970 (class 0 OID 0)
-- Dependencies: 224
-- Name: product_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.product_id_seq OWNED BY public.product.id;


--
-- TOC entry 225 (class 1259 OID 16423)
-- Name: review; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.review (
    id integer NOT NULL,
    member_id integer NOT NULL,
    product_id integer NOT NULL,
    rating integer NOT NULL,
    review_text text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- TOC entry 226 (class 1259 OID 16430)
-- Name: reviews_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.reviews_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- TOC entry 4971 (class 0 OID 0)
-- Dependencies: 226
-- Name: reviews_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.reviews_id_seq OWNED BY public.review.id;


--
-- TOC entry 227 (class 1259 OID 16431)
-- Name: sale_order; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.sale_order (
    id integer NOT NULL,
    member_id integer,
    order_datetime timestamp without time zone NOT NULL,
    status character varying(10)
);


--
-- TOC entry 228 (class 1259 OID 16434)
-- Name: sale_order_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.sale_order_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- TOC entry 4972 (class 0 OID 0)
-- Dependencies: 228
-- Name: sale_order_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.sale_order_id_seq OWNED BY public.sale_order.id;


--
-- TOC entry 229 (class 1259 OID 16435)
-- Name: sale_order_item; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.sale_order_item (
    id integer NOT NULL,
    sale_order_id integer NOT NULL,
    product_id integer NOT NULL,
    quantity numeric NOT NULL
);


--
-- TOC entry 230 (class 1259 OID 16440)
-- Name: sale_order_item_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.sale_order_item_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- TOC entry 4973 (class 0 OID 0)
-- Dependencies: 230
-- Name: sale_order_item_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.sale_order_item_id_seq OWNED BY public.sale_order_item.id;


--
-- TOC entry 4771 (class 2604 OID 16939)
-- Name: cart id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cart ALTER COLUMN id SET DEFAULT nextval('public.cart_id_seq'::regclass);


--
-- TOC entry 4772 (class 2604 OID 16946)
-- Name: cartItem id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."cartItem" ALTER COLUMN id SET DEFAULT nextval('public."cartItem_id_seq"'::regclass);


--
-- TOC entry 4757 (class 2604 OID 16441)
-- Name: comment id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.comment ALTER COLUMN id SET DEFAULT nextval('public.comments_id_seq'::regclass);


--
-- TOC entry 4759 (class 2604 OID 16442)
-- Name: member id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.member ALTER COLUMN id SET DEFAULT nextval('public.member_id_seq'::regclass);


--
-- TOC entry 4760 (class 2604 OID 16443)
-- Name: member_role id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.member_role ALTER COLUMN id SET DEFAULT nextval('public.member_role_id_seq'::regclass);


--
-- TOC entry 4761 (class 2604 OID 16444)
-- Name: product id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product ALTER COLUMN id SET DEFAULT nextval('public.product_id_seq'::regclass);


--
-- TOC entry 4773 (class 2604 OID 17514)
-- Name: product_discount id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_discount ALTER COLUMN id SET DEFAULT nextval('public.product_discount_id_seq'::regclass);


--
-- TOC entry 4764 (class 2604 OID 16445)
-- Name: review id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.review ALTER COLUMN id SET DEFAULT nextval('public.reviews_id_seq'::regclass);


--
-- TOC entry 4767 (class 2604 OID 16446)
-- Name: sale_order id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sale_order ALTER COLUMN id SET DEFAULT nextval('public.sale_order_id_seq'::regclass);


--
-- TOC entry 4768 (class 2604 OID 16447)
-- Name: sale_order_item id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sale_order_item ALTER COLUMN id SET DEFAULT nextval('public.sale_order_item_id_seq'::regclass);


--
-- TOC entry 4793 (class 2606 OID 16514)
-- Name: _prisma_migrations _prisma_migrations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public._prisma_migrations
    ADD CONSTRAINT _prisma_migrations_pkey PRIMARY KEY (id);


--
-- TOC entry 4799 (class 2606 OID 16948)
-- Name: cartItem cartItem_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."cartItem"
    ADD CONSTRAINT "cartItem_pkey" PRIMARY KEY (id);


--
-- TOC entry 4796 (class 2606 OID 16941)
-- Name: cart cart_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cart
    ADD CONSTRAINT cart_pkey PRIMARY KEY (id);


--
-- TOC entry 4775 (class 2606 OID 16449)
-- Name: comment comments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.comment
    ADD CONSTRAINT comments_pkey PRIMARY KEY (id);


--
-- TOC entry 4777 (class 2606 OID 16451)
-- Name: member member_email_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.member
    ADD CONSTRAINT member_email_key UNIQUE (email);


--
-- TOC entry 4779 (class 2606 OID 16453)
-- Name: member member_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.member
    ADD CONSTRAINT member_pkey PRIMARY KEY (id);


--
-- TOC entry 4783 (class 2606 OID 16455)
-- Name: member_role member_role_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.member_role
    ADD CONSTRAINT member_role_pkey PRIMARY KEY (id);


--
-- TOC entry 4781 (class 2606 OID 16457)
-- Name: member member_username_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.member
    ADD CONSTRAINT member_username_key UNIQUE (username);


--
-- TOC entry 4801 (class 2606 OID 17518)
-- Name: product_discount product_discount_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_discount
    ADD CONSTRAINT product_discount_pkey PRIMARY KEY (id);


--
-- TOC entry 4785 (class 2606 OID 16459)
-- Name: product product_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product
    ADD CONSTRAINT product_pkey PRIMARY KEY (id);


--
-- TOC entry 4787 (class 2606 OID 16461)
-- Name: review reviews_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.review
    ADD CONSTRAINT reviews_pkey PRIMARY KEY (id);


--
-- TOC entry 4791 (class 2606 OID 16463)
-- Name: sale_order_item sale_order_item_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sale_order_item
    ADD CONSTRAINT sale_order_item_pkey PRIMARY KEY (id);


--
-- TOC entry 4789 (class 2606 OID 16465)
-- Name: sale_order sale_order_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sale_order
    ADD CONSTRAINT sale_order_pkey PRIMARY KEY (id);


--
-- TOC entry 4797 (class 1259 OID 16950)
-- Name: cartItem_cart_id_product_id_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "cartItem_cart_id_product_id_key" ON public."cartItem" USING btree (cart_id, product_id);


--
-- TOC entry 4794 (class 1259 OID 16949)
-- Name: cart_memberId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "cart_memberId_key" ON public.cart USING btree ("memberId");


--
-- TOC entry 4811 (class 2606 OID 16961)
-- Name: cartItem cartItem_cart_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."cartItem"
    ADD CONSTRAINT "cartItem_cart_id_fkey" FOREIGN KEY (cart_id) REFERENCES public.cart(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- TOC entry 4812 (class 2606 OID 16956)
-- Name: cartItem cartItem_product_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."cartItem"
    ADD CONSTRAINT "cartItem_product_id_fkey" FOREIGN KEY (product_id) REFERENCES public.product(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- TOC entry 4810 (class 2606 OID 16951)
-- Name: cart cart_memberId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cart
    ADD CONSTRAINT "cart_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES public.member(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- TOC entry 4802 (class 2606 OID 16466)
-- Name: comment comments_member_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.comment
    ADD CONSTRAINT comments_member_id_fkey FOREIGN KEY (member_id) REFERENCES public.member(id) ON DELETE CASCADE;


--
-- TOC entry 4803 (class 2606 OID 16471)
-- Name: comment comments_review_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.comment
    ADD CONSTRAINT comments_review_id_fkey FOREIGN KEY (review_id) REFERENCES public.review(id) ON DELETE CASCADE;


--
-- TOC entry 4804 (class 2606 OID 16476)
-- Name: member fk_member_role_id; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.member
    ADD CONSTRAINT fk_member_role_id FOREIGN KEY (role) REFERENCES public.member_role(id);


--
-- TOC entry 4808 (class 2606 OID 16481)
-- Name: sale_order_item fk_sale_order_item_product; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sale_order_item
    ADD CONSTRAINT fk_sale_order_item_product FOREIGN KEY (product_id) REFERENCES public.product(id);


--
-- TOC entry 4809 (class 2606 OID 16486)
-- Name: sale_order_item fk_sale_order_item_sale_order; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sale_order_item
    ADD CONSTRAINT fk_sale_order_item_sale_order FOREIGN KEY (sale_order_id) REFERENCES public.sale_order(id);


--
-- TOC entry 4807 (class 2606 OID 16491)
-- Name: sale_order fk_sale_order_member; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sale_order
    ADD CONSTRAINT fk_sale_order_member FOREIGN KEY (member_id) REFERENCES public.member(id);


--
-- TOC entry 4813 (class 2606 OID 17519)
-- Name: product_discount product_discount_productId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_discount
    ADD CONSTRAINT "product_discount_productId_fkey" FOREIGN KEY ("productId") REFERENCES public.product(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- TOC entry 4805 (class 2606 OID 16496)
-- Name: review reviews_member_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.review
    ADD CONSTRAINT reviews_member_id_fkey FOREIGN KEY (member_id) REFERENCES public.member(id) ON DELETE CASCADE;


--
-- TOC entry 4806 (class 2606 OID 16501)
-- Name: review reviews_product_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.review
    ADD CONSTRAINT reviews_product_id_fkey FOREIGN KEY (product_id) REFERENCES public.product(id) ON DELETE CASCADE;


-- Completed on 2025-08-12 11:07:22

--
-- PostgreSQL database dump complete
--

