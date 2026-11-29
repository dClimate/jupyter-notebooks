import { defineRailway, github, preserve, project, service } from "railway/iac";

export default defineRailway(({ environment }) => {
  const projectName = "DeSci Workstation";
  const repository = "dClimate/jupyter-notebooks";
  const replicas = { "us-east4-eqdc4a": 1 };
  const notebookBuild = { builder: "DOCKERFILE", dockerfilePath: "Dockerfile.jupyter" } as const;
  const notebookRestart = { restartPolicyType: "ON_FAILURE", restartPolicyMaxRetries: 10 } as const;
  const proxyRestart = { restartPolicyType: "ON_FAILURE", restartPolicyMaxRetries: 5 } as const;

  if (environment === "production") {
    const notebook = service("jupyter-notebooks", {
      source: github(repository, { branch: "main", checkSuites: false }),
      build: notebookBuild,
      start: "/scripts/start.sh",
      deploy: notebookRestart,
      replicas,
      networking: { tcpProxies: { "4001": {} } },
      env: {
        GOLOG_LOG_LEVE: preserve(),
        JUPYTER_TOKEN: preserve(),
        PORT: preserve(),
      },
    });

    return project(projectName, { resources: [notebook] });
  }

  if (environment === "test") {
    const source = github(repository, {
      branch: "fix-expose-sockets-railway",
      checkSuites: false,
    });
    const notebook = service("jupyter-ipfs", {
      source,
      build: notebookBuild,
      start: "/scripts/start.sh",
      deploy: notebookRestart,
      replicas,
      networking: { privateNetworkEndpoint: "refreshing-blessing" },
      env: {
        CADDY_PROXY_ORIGIN: preserve(),
        IPFS_API_PASS: preserve(),
        IPFS_API_USER: preserve(),
        IPFS_WS_PROXY_URL: preserve(),
        JUPYTER_TOKEN: preserve(),
      },
    });

    const gateway = service("ipfs-gateway", {
      source,
      build: { builder: "DOCKERFILE", dockerfilePath: "Dockerfile.gateway" },
      deploy: proxyRestart,
      replicas,
      networking: { privateNetworkEndpoint: "satisfied-adaptation" },
      env: { PORT: preserve(), "jupyter-ipfs": preserve() },
    });

    const wsProxy = service("ipfs-ws-proxy", {
      source,
      build: { builder: "DOCKERFILE", dockerfilePath: "Dockerfile-ipfs-ws-proxy.caddy" },
      deploy: proxyRestart,
      replicas,
      networking: { privateNetworkEndpoint: "perpetual-reflection" },
      env: { PORT: preserve(), "jupyter-ipfs": preserve() },
    });

    return project(projectName, { resources: [notebook, gateway, wsProxy] });
  }

  throw new Error(`Select the production or test Railway environment (received ${environment}).`);
});
