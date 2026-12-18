ALTER TABLE leases ADD CONSTRAINT lease_initial_duration_reasonable CHECK(ends_on <= starts_on + interval '30 years');
CREATE FUNCTION monthly_due_dates(begin_date date, end_date date)
RETURNS SETOF date LANGUAGE sql IMMUTABLE STRICT AS $$
  SELECT due_on
  FROM (
    SELECT (begin_date + make_interval(months => offset_month))::date AS due_on
    FROM generate_series(0, 12*(extract(year FROM end_date)::int-extract(year FROM begin_date)::int)
      + extract(month FROM end_date)::int-extract(month FROM begin_date)::int) AS month_series(offset_month)
  ) dates WHERE due_on<end_date
$$;
