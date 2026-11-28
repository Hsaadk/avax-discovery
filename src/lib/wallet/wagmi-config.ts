import { createConfig, http, injected, type CreateConnectorFn } from "wagmi";
import { walletConnect } from "wagmi/connectors";
import {
  AVALANCHE_MAINNET_RPC,
  avalancheMainnetChain,
} from "@/networks/avalanche";

const wcProjectId = process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID?.trim();
const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

const connectors: CreateConnectorFn[] = [
  injected({
    shimDisconnect: true,
  }),
];

if (wcProjectId) {
  connectors.push(
    walletConnect({
      projectId: wcProjectId,
      showQrModal: true,
      metadata: {
        name: "Avax Discovery",
        description: "Avalanche Ecosystem Explorer & Non-Custodial Mini Wallet",
        url: appUrl,
        icons: [`${appUrl}/logos/avalanche.png`],
      },
    })
  );
}

export const wagmiConfig = createConfig({
  chains: [avalancheMainnetChain],
  connectors,
  transports: {
    [avalancheMainnetChain.id]: http(AVALANCHE_MAINNET_RPC),
  },
  ssr: true,
});
