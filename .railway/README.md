# DeSci Workstation on Railway

`railway.ts` describes the existing Railway services by environment.

| Environment | Source branch | Services |
| --- | --- | --- |
| `production` | `main` | `jupyter-notebooks` |
| `test` | `fix-expose-sockets-railway` | `jupyter-ipfs`, `ipfs-gateway`, `ipfs-ws-proxy` |

Keep the existing service names so Railway can match the live resources.
Removing a declaration can schedule its deletion. Railway retains the
generated public domains. The configuration keeps production's TCP proxy and
the existing variable values and references through `preserve()`.

Both notebook images copy `notebooks/` during the Docker build. Railway's live
deployment manifests had no Git sync configuration. Changes to notebooks are
delivered through the existing source deployments.

## Plan and apply

From the repository root with Node.js 22 or later and Railway CLI 5.77.0 or later:

```sh
npm --prefix .railway ci
npm --prefix .railway run railway:check
railway link --project dba1dc0b-0430-45f8-8120-7e2db2c58ed3 --environment production
railway config plan --environment production --detailed-exit-code
railway config plan --environment test --detailed-exit-code
```

Review the selected environment and every proposed change before running
`railway config apply --environment <production|test>`. Run the plan again
after applying to check for drift. GitHub pushes still trigger source
deployments on their configured branch. Infrastructure changes require an
explicit apply.

After a deploy, confirm that the service's latest deployment uses the intended
commit and Dockerfile, with no settings attributed to a legacy file. Verify
that the notebook routes reach Jupyter sign-in and that the test proxies
respond on their existing public domains.
