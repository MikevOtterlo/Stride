# Uitgestelde e-mailbevestiging voor STRIDE

De productie-instelling staat onder [Authentication → Sign In / Providers](https://supabase.com/dashboard/project/troeznmuccuxvvnnhhtw/auth/providers). Tijdens de tijdelijke periode krijgen nieuwe e-mailaccounts direct een sessie. Supabase behandelt ze vanaf dat moment als bevestigd.

## E-mailbevestiging hervatten

1. Configureer de afzender en test de SMTP-bezorging met een eigen testadres.
2. Schakel **Confirm email** weer in en controleer met een nieuw testaccount dat de bevestigingsmail aankomt.
3. Sluit de tijdelijke periode af in de SQL-editor.

```sql
update stride_private.email_confirmation_deferrals
set ended_at = clock_timestamp()
where ended_at is null;
```

## Verificatielinks sturen aan de tijdelijke groep

Open de lijst als beheerder in de SQL-editor. Gebruik het resultaat uitsluitend voor de bevestigingsronde.

```sql
select user_id, email, registered_at
from stride_private.deferred_email_confirmation_accounts
order by registered_at;
```

Gebruik voor deze bestaande accounts de **Magic Link**-mail. Supabase behandelt de oorspronkelijke registratie al als bevestigd, dus gebruik hiervoor een verse link naar het huidige e-mailadres. Stel de Magic Link-mail zo in dat de ontvanger weet waarom STRIDE om deze bevestiging vraagt. Test de mail eerst met een bestaand testaccount. Houd bij verzending rekening met de ingestelde Auth- en SMTP-limieten.

```js
await supabase.auth.signInWithOtp({
  email,
  options: {
    shouldCreateUser: false,
    emailRedirectTo: 'https://mikevotterlo.github.io/Stride/'
  }
})
```

De e-mail gebruikt het huidige adres. De link bewijst toegang tot dat postvak zodra de ontvanger de link gebruikt. De lijst toont wie in aanmerking komt voor de mail. Supabase vult voor deze accounts al bij aanmelding een bevestigingsdatum in. Gebruik die datum daarom niet als bewijs dat iemand de latere link heeft geopend.

[Supabase Magic Link API](https://supabase.com/docs/reference/javascript/auth-signinwithotp) · [Supabase-e-mailsjablonen](https://supabase.com/docs/guides/auth/auth-email-templates)
