-- Salto de GPS nas corridas (2/1/2027). Cópia do que está no banco da Nexos, para consulta e histórico.
-- nx_corrida_est: melhores tempos da corrida (coluna gerada est); nenhum passa por trecho com salto.
-- nx_gps_ajustar + nx_corrida_gps (gatilho): corrige a distância da série ou marca o km com salto antes de gravar.
-- Teste do lado do app: scripts/testes/recordes-gps.test.js

CREATE OR REPLACE FUNCTION public.nx_corrida_est(a jsonb, tipo text)
 RETURNS jsonb
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO ''
AS $function$
declare
  d float8[]; t float8[]; f float8[]; n int; alvo float8; i int; j int; dd float8; tt float8; best float8;
  m jsonb := '{}'; h jsonb := '{}'; hc float8[] := array_fill(0::float8, array[60]); k int; dt float8; b int;
  vmax float8; lim float8; ruim boolean[]; cum int[]; ini int; sp float8;
begin
  if a is null or jsonb_typeof(a->'serie') <> 'object' or jsonb_typeof(a->'serie'->'d') <> 'array'
     or jsonb_typeof(a->'serie'->'t') <> 'array' then return null; end if;
  select array_agg(case when jsonb_typeof(x) = 'number' then x::text::float8 end order by o) into d
    from jsonb_array_elements(a->'serie'->'d') with ordinality as e(x, o);
  select array_agg(case when jsonb_typeof(x) = 'number' then x::text::float8 end order by o) into t
    from jsonb_array_elements(a->'serie'->'t') with ordinality as e(x, o);
  if jsonb_typeof(a->'serie'->'fc') = 'array' then
    select array_agg(case when jsonb_typeof(x) = 'number' then x::text::float8 end order by o) into f
      from jsonb_array_elements(a->'serie'->'fc') with ordinality as e(x, o);
  end if;
  n := least(coalesce(array_length(d, 1), 0), coalesce(array_length(t, 1), 0));
  if n < 5 then return null; end if;
  -- salto de GPS: trecho de 10 s ou mais em que a distância anda mais rápido do que a velocidade máxima que o próprio
  -- relógio informou (com folga), ou acima de 8,5 m/s quando o relógio não informa. Nenhum melhor tempo pode passar
  -- por um trecho desses (foi assim que saiu um "1 km em 3:07" que o atleta não correu). Mesma regra de gpsSaltos no app.
  vmax := case when jsonb_typeof(a->'extras'->'vel_max_rel') = 'number' then (a->'extras'->>'vel_max_rel')::float8 end;
  lim := case when vmax >= 2 then greatest(vmax * 1.3, vmax + 1.0) else 8.5 end;
  ruim := array_fill(false, array[n]); cum := array_fill(0, array[n]);
  for k in 2..n loop
    continue when d[k] is null or t[k] is null or d[k - 1] is null or t[k - 1] is null or t[k] <= t[k - 1];
    sp := (d[k] - d[k - 1]) / (t[k] - t[k - 1]);
    ruim[k] := sp > lim;
  end loop;
  ini := null;
  for k in 2..n + 1 loop
    if k <= n and ruim[k] then
      if ini is null then ini := k; end if;
    elsif ini is not null then
      if t[k - 1] - t[ini - 1] < 10 then for b in ini..k - 1 loop ruim[b] := false; end loop; end if;
      ini := null;
    end if;
  end loop;
  for k in 2..n loop cum[k] := cum[k - 1] + (case when ruim[k] then 1 else 0 end); end loop;
  -- melhores esforços (não vale para esteira: a distância da esteira não é medida pelo GPS)
  if coalesce(tipo, '') <> 'esteira' then
    foreach alvo in array array[400, 1000, 5000, 10000, 15000, 21097.5, 30000, 42195, 50000, 100000]::float8[] loop
      exit when d[n] is not null and d[n] < alvo;
      best := null; i := 1;
      for j in 2..n loop
        continue when d[j] is null or t[j] is null;
        while i < j - 1 and (d[i + 1] is null or t[i + 1] is null or d[j] - d[i + 1] >= alvo) loop i := i + 1; end loop;
        continue when d[i] is null or t[i] is null;
        dd := d[j] - d[i];
        if dd >= alvo and dd < alvo * 1.15 and cum[j] - cum[i] = 0 then
          tt := (t[j] - t[i]) * alvo / dd;
          if tt / (alvo / 1000) >= 150 and (best is null or tt < best) then best := tt; end if;
        end if;
      end loop;
      if best is not null then m := m || jsonb_build_object(round(alvo)::int::text, round(best)::int); end if;
    end loop;
  end if;
  -- tempo em cada faixa de 5 bpm (de 0 a 295)
  if f is not null then
    for k in 2..least(n, coalesce(array_length(f, 1), 0)) loop
      continue when f[k] is null or f[k] < 40 or f[k] > 240 or t[k] is null or t[k - 1] is null;
      dt := t[k] - t[k - 1];
      continue when dt <= 0 or dt > 120;
      b := floor(f[k] / 5)::int + 1;
      hc[b] := hc[b] + dt;
    end loop;
    for b in 1..60 loop
      if hc[b] > 0 then h := h || jsonb_build_object(((b - 1) * 5)::text, round(hc[b])::int); end if;
    end loop;
  end if;
  if cum[n] > 0 then return jsonb_build_object('m', m, 'h', h, 'gps', cum[n]); end if;
  return jsonb_build_object('m', m, 'h', h);
end $function$
;

CREATE OR REPLACE FUNCTION privado.nx_corrida_gps()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare r record;
begin
  if new.analise is null or coalesce(new.tipo, '') = 'esteira' then return new; end if;
  begin
    select * into r from privado.nx_gps_ajustar(new.analise, new.parciais);
    new.analise := r.a2; new.parciais := r.p2;
  exception when others then
    -- a corrida nunca deixa de ser gravada por causa desta conferência
    raise warning 'nx_corrida_gps: %', sqlerrm;
  end;
  return new;
end $function$
;

CREATE OR REPLACE FUNCTION privado.nx_gps_ajustar(a jsonb, p jsonb, OUT a2 jsonb, OUT p2 jsonb)
 RETURNS record
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO ''
AS $function$
declare
  d float8[]; t float8[]; c float8[]; f float8[]; nd float8[]; vel float8[]; ruim boolean[];
  n int; k int; b int; ini int; vmax float8; lim float8; sp float8; dt float8; med float8; exc float8 := 0; falta float8 := 0;
  saltos int := 0; temcad boolean; lento boolean; fator float8; vm float8 := 0; ex jsonb;
  km int; tk float8; t0 float8; d0 float8; i0 int; soma float8; cnt int; fr float8; e jsonb; lo float8; hi float8; idx int; tem boolean;
begin
  a2 := a; p2 := p;
  if a is null or jsonb_typeof(a->'serie') <> 'object' or jsonb_typeof(a->'serie'->'d') <> 'array'
     or jsonb_typeof(a->'serie'->'t') <> 'array' then return; end if;
  if (a->'extras') ? 'gps_ajuste' or (a->'extras') ? 'gps_salto' then return; end if;
  select array_agg(case when jsonb_typeof(x) = 'number' then x::text::float8 end order by o) into d from jsonb_array_elements(a->'serie'->'d') with ordinality as z(x, o);
  select array_agg(case when jsonb_typeof(x) = 'number' then x::text::float8 end order by o) into t from jsonb_array_elements(a->'serie'->'t') with ordinality as z(x, o);
  n := least(coalesce(array_length(d, 1), 0), coalesce(array_length(t, 1), 0));
  if n < 10 then return; end if;
  for k in 1..n loop if d[k] is null or t[k] is null then return; end if; end loop;
  temcad := jsonb_typeof(a->'serie'->'cad') = 'array';
  if temcad then select array_agg(case when jsonb_typeof(x) = 'number' then x::text::float8 end order by o) into c from jsonb_array_elements(a->'serie'->'cad') with ordinality as z(x, o); end if;
  if jsonb_typeof(a->'serie'->'fc') = 'array' then select array_agg(case when jsonb_typeof(x) = 'number' then x::text::float8 end order by o) into f from jsonb_array_elements(a->'serie'->'fc') with ordinality as z(x, o); end if;
  vmax := case when jsonb_typeof(a->'extras'->'vel_max_rel') = 'number' then (a->'extras'->>'vel_max_rel')::float8 end;
  lim := case when vmax >= 2 then greatest(vmax * 1.3, vmax + 1.0) else 8.5 end;
  ruim := array_fill(false, array[n]); vel := array_fill(0::float8, array[n]);
  for k in 2..n loop
    dt := t[k] - t[k - 1];
    if dt > 0 then vel[k] := (d[k] - d[k - 1]) / dt; ruim[k] := vel[k] > lim; end if;
  end loop;
  ini := null;
  for k in 2..n + 1 loop
    if k <= n and ruim[k] then if ini is null then ini := k; end if;
    elsif ini is not null then
      if t[k - 1] - t[ini - 1] < 10 then for b in ini..k - 1 loop ruim[b] := false; end loop; end if;
      ini := null;
    end if;
  end loop;
  for k in 2..n loop if ruim[k] then saltos := saltos + 1; end if; end loop;
  if saltos = 0 then return; end if;
  ex := coalesce(a->'extras', '{}'::jsonb);
  select percentile_disc(0.5) within group (order by v), count(*) into med, cnt from (select vel[g] v from generate_series(2, n) g where not ruim[g] and vel[g] > 1.5) s;
  if cnt >= 10 and temcad then
    for k in 2..n loop
      dt := t[k] - t[k - 1];
      if ruim[k] then exc := exc + (vel[k] - med) * dt;
      elsif vel[k] < med * 0.7 and coalesce(c[k], 0) >= 150 then falta := falta + (med - vel[k]) * dt; end if;
    end loop;
  end if;
  if falta > 0 and exc / falta between 0.75 and 1.35 then
    -- devolve a distância: o salto passa ao ritmo normal e os trechos lentos recebem o que faltava, na proporção
    nd := array_fill(d[1], array[n]);
    for k in 2..n loop
      dt := t[k] - t[k - 1];
      lento := not ruim[k] and vel[k] < med * 0.7 and coalesce(c[k], 0) >= 150;
      sp := case when ruim[k] then med when lento then vel[k] + (med - vel[k]) * exc / falta else vel[k] end;
      nd[k] := nd[k - 1] + sp * dt;
    end loop;
    fator := case when nd[n] > nd[1] then (d[n] - d[1]) / (nd[n] - nd[1]) else 1 end; -- o total da corrida não muda
    for k in 1..n loop nd[k] := round(d[1] + (nd[k] - d[1]) * fator); end loop;
    for k in 1..n loop
      b := greatest(1, k - 3); dt := t[k] - t[b];
      vel[k] := case when dt > 0 then round(((nd[k] - nd[b]) / dt)::numeric, 2)::float8 else 0 end;
      if vel[k] > vm then vm := vel[k]; end if;
    end loop;
    a2 := jsonb_set(jsonb_set(a, '{serie,d}', to_jsonb(nd)), '{serie,vel}', to_jsonb(vel));
    a2 := jsonb_set(a2, '{extras}', ex || jsonb_build_object('vel_max', vm, 'gps_ajuste', jsonb_build_object('metros', round(exc), 'saltos', saltos)));
    -- parciais refeitas pela série corrigida: km cheios (com a FC média do km) e a sobra final acima de 150 m
    p2 := '[]'::jsonb; km := 1; t0 := 0; d0 := 0; soma := 0; cnt := 0;
    for k in 1..n loop
      if f is not null and coalesce(f[k], 0) > 0 then soma := soma + f[k]; cnt := cnt + 1; end if;
      while nd[k] >= km * 1000 loop
        fr := case when k > 1 and nd[k] > nd[k - 1] then (km * 1000 - nd[k - 1]) / (nd[k] - nd[k - 1]) else 1 end;
        tk := case when k > 1 then t[k - 1] + fr * (t[k] - t[k - 1]) else t[k] end;
        p2 := p2 || jsonb_build_object('km', km, 'seg', round(tk - t0), 'fc', case when cnt > 0 then round(soma / cnt) end);
        t0 := tk; d0 := km * 1000; soma := 0; cnt := 0; km := km + 1;
      end loop;
    end loop;
    if nd[n] - d0 > 150 then
      p2 := p2 || jsonb_build_object('km', round(((km - 1) + (nd[n] - d0) / 1000)::numeric, 2), 'seg', round(t[n] - t0), 'fc', case when cnt > 0 then round(soma / cnt) end, 'parcial', true);
    end if;
    return;
  end if;
  -- sem correção segura: marca só o km que tem salto; os tempos gravados ficam como estão
  a2 := jsonb_set(a, '{extras}', ex || jsonb_build_object('gps_salto', saltos));
  if jsonb_typeof(p) = 'array' then
    p2 := '[]'::jsonb; idx := 0;
    for e in select x from jsonb_array_elements(p) with ordinality as z(x, o) order by o loop
      lo := idx * 1000; hi := case when coalesce((e->>'parcial')::boolean, false) then 1e12 else (idx + 1) * 1000 end; tem := false;
      for k in 2..n loop if ruim[k] and d[k] > lo and d[k - 1] < hi then tem := true; exit; end if; end loop;
      p2 := p2 || case when tem then e || '{"gps":true}'::jsonb else e end;
      idx := idx + 1;
    end loop;
  end if;
end $function$
;

drop trigger if exists nx_corridas_gps on public.nx_corridas;
create trigger nx_corridas_gps before insert or update of analise on public.nx_corridas for each row execute function privado.nx_corrida_gps();
