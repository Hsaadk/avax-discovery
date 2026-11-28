import type { PrismaClient } from "@prisma/client";

const REVIEW_DATE = new Date("2026-11-28T00:00:00.000Z");

export const CATEGORIES_SEED = [
  {
    name: "DeFi",
    slug: "defi",
    description: "Decentralized finance protocols, yield, liquidity, and trading on Avalanche.",
    icon: "Coins",
    sortOrder: 1,
  },
  {
    name: "Decentralized Exchanges",
    slug: "dex",
    description: "AMM, CLOB, and perpetual exchanges operating on Avalanche C-Chain and L1s.",
    icon: "ArrowLeftRight",
    sortOrder: 2,
  },
  {
    name: "Lending",
    slug: "lending",
    description: "Non-custodial money markets for supplying and borrowing digital assets.",
    icon: "Landmark",
    sortOrder: 3,
  },
  {
    name: "Liquid Staking",
    slug: "liquid-staking",
    description: "Stake AVAX while retaining liquid, DeFi-composable staking receipts.",
    icon: "Droplets",
    sortOrder: 4,
  },
  {
    name: "Gaming",
    slug: "gaming",
    description: "Web3 games, studios, and gaming L1s built on Avalanche.",
    icon: "Gamepad2",
    sortOrder: 5,
  },
  {
    name: "NFTs",
    slug: "nfts",
    description: "NFT marketplaces, digital collectibles, and creator tooling.",
    icon: "Sparkles",
    sortOrder: 6,
  },
  {
    name: "SocialFi",
    slug: "socialfi",
    description: "Decentralized social networks and creator monetization applications.",
    icon: "Users",
    sortOrder: 7,
  },
  {
    name: "AI",
    slug: "ai",
    description: "Decentralized AI agents, compute coordination, and verifiable inference.",
    icon: "Cpu",
    sortOrder: 8,
  },
  {
    name: "Infrastructure",
    slug: "infrastructure",
    description: "Wallets, RPCs, oracles, indexing, and core Avalanche ecosystem tooling.",
    icon: "Server",
    sortOrder: 9,
  },
  {
    name: "Developer Tools",
    slug: "developer-tools",
    description: "SDKs, block explorers, and smart contract development frameworks.",
    icon: "Code2",
    sortOrder: 10,
  },
  {
    name: "Payments",
    slug: "payments",
    description: "Stablecoin rails, on-ramps, and merchant crypto settlement solutions.",
    icon: "CreditCard",
    sortOrder: 11,
  },
  {
    name: "Bridges",
    slug: "bridges",
    description: "Cross-chain messaging and asset bridging protocols connecting Avalanche.",
    icon: "GitBranch",
    sortOrder: 12,
  },
  {
    name: "Real World Assets",
    slug: "rwa",
    description: "Tokenized treasuries, institutional funds, and on-chain real-world assets.",
    icon: "Building2",
    sortOrder: 13,
  },
];

export const NETWORKS_SEED = [
  {
    name: "Avalanche C-Chain",
    slug: "mainnet",
    chainId: 43114,
    rpcUrl: "https://api.avax.network/ext/bc/C/rpc",
    explorerUrl: "https://explorer.avax.network/c-chain",
    currencySymbol: "AVAX",
    isTestnet: false,
  },
];

export async function seedDatabase(prisma: PrismaClient) {
  const adminEmail = process.env.ADMIN_EMAIL || "admin@avaxhub.local";
  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      email: adminEmail,
      displayName: "AVAX HUB Moderator",
      role: "ADMIN",
    },
  });

  const categoryMap = new Map<string, string>();
  for (const cat of CATEGORIES_SEED) {
    const record = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name, description: cat.description, icon: cat.icon, sortOrder: cat.sortOrder },
      create: cat,
    });
    categoryMap.set(cat.slug, record.id);
  }

  const mainnet = await prisma.network.upsert({
    where: { chainId: 43114 },
    update: {
      name: "Avalanche C-Chain",
      rpcUrl: "https://api.avax.network/ext/bc/C/rpc",
      explorerUrl: "https://explorer.avax.network/c-chain",
      isTestnet: false,
    },
    create: NETWORKS_SEED[0],
  });

  const mainnetId = mainnet.id;

  const projects = [
    {
      name: "LFJ (Trader Joe)",
      slug: "lfj-trader-joe",
      logoUrl: "/logos/lfj.jpg",
      tagline: "Native Avalanche decentralized exchange powered by Liquidity Book AMM.",
      description:
        "LFJ (formerly Trader Joe) is a leading decentralized trading platform native to Avalanche. Its Liquidity Book architecture enables concentrated liquidity bins, zero-slippage swaps within active bins, and dynamic surge pricing for liquidity providers.",
      website: "https://lfj.gg",
      documentationUrl: "https://docs.lfj.gg",
      twitterUrl: "https://x.com/LFJ_gg",
      githubUrl: "https://github.com/lfj-gg",
      categorySlug: "dex",
      projectType: "DAPP",
      status: "ACTIVE",
      verificationStatus: "CONTRACT_VERIFIED",
      featured: true,
      contractSourceNote: "JOE ERC-20 token contract cross-checked against Snowtrace and official documentation.",
      auditLinks: JSON.stringify([
        { label: "LFJ Security Documentation", url: "https://docs.lfj.gg" },
      ]),
      contracts: [
        {
          label: "JOE Token (ERC-20)",
          address: "0x6e84a6216EA6dACC71eE8E6b0a5B7322EEbC0fDd",
          contractType: "TOKEN",
          verificationStatus: "CONTRACT_VERIFIED",
          sourceUrl: "https://snowtrace.io/token/0x6e84a6216EA6dACC71eE8E6b0a5B7322EEbC0fDd",
        },
      ],
    },
    {
      name: "BENQI",
      slug: "benqi",
      logoUrl: "/logos/benqi.jpg",
      tagline: "Avalanche liquid staking (sAVAX) and non-custodial liquidity markets.",
      description:
        "BENQI is a core DeFi protocol suite built on Avalanche C-Chain. It offers BENQI Liquid Staking (sAVAX) allowing users to earn validator staking rewards while using sAVAX across DeFi, alongside algorithmic lending and borrowing markets.",
      website: "https://benqi.fi",
      documentationUrl: "https://docs.benqi.fi",
      twitterUrl: "https://x.com/BenqiFinance",
      githubUrl: "https://github.com/Benqi-fi",
      categorySlug: "liquid-staking",
      projectType: "DAPP",
      status: "ACTIVE",
      verificationStatus: "CONTRACT_VERIFIED",
      featured: true,
      contractSourceNote: "QI and sAVAX contracts cross-checked against official BENQI docs and Snowtrace.",
      auditLinks: JSON.stringify([
        { label: "BENQI Docs & Audits", url: "https://docs.benqi.fi" },
      ]),
      contracts: [
        {
          label: "sAVAX Liquid Staking Token",
          address: "0x2b2C81e08f1af8835a78Bb2A90ae924ace0eA4bE",
          contractType: "TOKEN",
          verificationStatus: "CONTRACT_VERIFIED",
          sourceUrl: "https://snowtrace.io/token/0x2b2C81e08f1af8835a78Bb2A90ae924ace0eA4bE",
        },
        {
          label: "QI Governance Token",
          address: "0x8729438EB15e2C8B576fCc6AeCdA6A148776C0F5",
          contractType: "TOKEN",
          verificationStatus: "CONTRACT_VERIFIED",
          sourceUrl: "https://snowtrace.io/token/0x8729438EB15e2C8B576fCc6AeCdA6A148776C0F5",
        },
      ],
    },
    {
      name: "Aave V3",
      slug: "aave-v3",
      logoUrl: "/logos/aave.png",
      tagline: "Decentralized non-custodial liquidity and lending protocol on Avalanche.",
      description:
        "Aave V3 is an open-source, non-custodial liquidity market protocol deployed on Avalanche C-Chain. Users can supply AVAX, USDC, WETH.e, BTC.b, and other supported assets to earn yield or use them as collateral with Efficiency Mode (E-Mode) and Isolation Mode.",
      website: "https://aave.com",
      documentationUrl: "https://docs.aave.com",
      twitterUrl: "https://x.com/aave",
      githubUrl: "https://github.com/aave/aave-v3-core",
      categorySlug: "lending",
      projectType: "DAPP",
      status: "ACTIVE",
      verificationStatus: "OFFICIAL_LINKS_CHECKED",
      featured: true,
      contractSourceNote: "Official Aave V3 Avalanche deployment addresses are maintained in docs.aave.com.",
      auditLinks: JSON.stringify([
        { label: "Aave Security & Audits", url: "https://docs.aave.com/developers/deployed-contracts/v3-mainnet/avalanche" },
      ]),
      contracts: [],
    },
    {
      name: "GMX",
      slug: "gmx",
      logoUrl: "/logos/gmx.png",
      tagline: "Decentralized spot and perpetual futures exchange on Avalanche.",
      description:
        "GMX is a decentralized perpetual and spot exchange deployed on Avalanche C-Chain and Arbitrum. It supports low-price-impact swaps and leveraged perpetual trading backed by multi-asset liquidity pools.",
      website: "https://gmx.io",
      documentationUrl: "https://docs.gmx.io",
      twitterUrl: "https://x.com/GMX_IO",
      githubUrl: "https://github.com/gmx-io",
      categorySlug: "defi",
      projectType: "DAPP",
      status: "ACTIVE",
      verificationStatus: "CONTRACT_VERIFIED",
      featured: true,
      contractSourceNote: "GMX token address on Avalanche C-Chain verified via Snowtrace.",
      auditLinks: JSON.stringify([
        { label: "GMX Documentation & Audits", url: "https://docs.gmx.io" },
      ]),
      contracts: [
        {
          label: "GMX Token (Avalanche)",
          address: "0x62edc0692BD897D2295872a9FFCac5425011c661",
          contractType: "TOKEN",
          verificationStatus: "CONTRACT_VERIFIED",
          sourceUrl: "https://snowtrace.io/token/0x62edc0692BD897D2295872a9FFCac5425011c661",
        },
      ],
    },
    {
      name: "Dexalot",
      slug: "dexalot",
      logoUrl: "/logos/dexalot.png",
      tagline: "Central limit order book (CLOB) DEX running on its own Avalanche L1.",
      description:
        "Dexalot brings a traditional centralized-exchange-style central limit order book (CLOB) on-chain using a dedicated Avalanche L1 subnet paired with Avalanche C-Chain settlement for fast, transparent, zero-slippage limit orders.",
      website: "https://dexalot.com",
      documentationUrl: "https://docs.dexalot.com",
      twitterUrl: "https://x.com/dexalot",
      githubUrl: "https://github.com/Dexalot",
      categorySlug: "dex",
      projectType: "DAPP",
      status: "ACTIVE",
      verificationStatus: "OFFICIAL_LINKS_CHECKED",
      featured: true,
      contractSourceNote: "Official links verified against dexalot.com and docs.dexalot.com.",
      auditLinks: JSON.stringify([
        { label: "Dexalot Documentation", url: "https://docs.dexalot.com" },
      ]),
      contracts: [],
    },
    {
      name: "Core",
      slug: "core-wallet",
      logoUrl: "/logos/core.png",
      tagline: "Non-custodial Web3 wallet, bridge, staking hub, and portfolio suite for Avalanche.",
      description:
        "Core is a non-custodial wallet and command center designed for Avalanche C-Chain, P-Chain, X-Chain, Avalanche L1s, Bitcoin, and Ethereum. It includes native staking, cross-chain bridging, and portfolio analytics.",
      website: "https://core.app",
      documentationUrl: "https://support.avax.network",
      twitterUrl: "https://x.com/coreapp",
      categorySlug: "infrastructure",
      projectType: "INFRASTRUCTURE",
      status: "ACTIVE",
      verificationStatus: "OFFICIAL_LINKS_CHECKED",
      featured: true,
      contractSourceNote: "Official Core web app and browser extension portal.",
      auditLinks: null,
      contracts: [],
    },
    {
      name: "OpenSea",
      slug: "opensea-avalanche",
      logoUrl: "/logos/opensea.png",
      tagline: "Multi-chain NFT marketplace supporting Avalanche C-Chain collections.",
      description:
        "OpenSea is a major Web3 marketplace for NFTs and digital collectibles, supporting browsing, listing, and trading ERC-721 and ERC-1155 collections deployed on Avalanche C-Chain.",
      website: "https://opensea.io",
      documentationUrl: "https://docs.opensea.io",
      twitterUrl: "https://x.com/opensea",
      categorySlug: "nfts",
      projectType: "DAPP",
      status: "ACTIVE",
      verificationStatus: "OFFICIAL_LINKS_CHECKED",
      featured: false,
      contractSourceNote: "Official marketplace URL checked; collection contracts vary per creator.",
      auditLinks: null,
      contracts: [],
    },
    {
      name: "Avalanche Developer Hub",
      slug: "avalanche-dev-hub",
      logoUrl: "/logos/avalanche.png",
      tagline: "Official documentation, AvaCloud tooling, and Avalanche L1 developer resources.",
      description:
        "Comprehensive technical documentation, CLI guides, and Avalanche Interchain Messaging (ICM) specifications for building smart contracts and sovereign L1 blockchains on Avalanche.",
      website: "https://docs.avax.network",
      documentationUrl: "https://docs.avax.network",
      githubUrl: "https://github.com/ava-labs",
      categorySlug: "developer-tools",
      projectType: "INFRASTRUCTURE",
      status: "ACTIVE",
      verificationStatus: "OFFICIAL_LINKS_CHECKED",
      featured: false,
      contractSourceNote: "Developer documentation portal.",
      auditLinks: null,
      contracts: [],
    },
    {
      name: "Stargate Finance",
      slug: "stargate-finance",
      logoUrl: "/logos/stargate.jpg",
      tagline: "Omnichain liquidity transport and cross-chain bridge supporting Avalanche.",
      description:
        "Stargate is a composable omnichain liquidity bridge built on LayerZero, enabling native asset transfers such as USDC and USDT between Avalanche C-Chain and other EVM networks.",
      website: "https://stargate.finance",
      documentationUrl: "https://stargateprotocol.gitbook.io/stargate",
      twitterUrl: "https://x.com/StargateFinance",
      categorySlug: "bridges",
      projectType: "DAPP",
      status: "ACTIVE",
      verificationStatus: "OFFICIAL_LINKS_CHECKED",
      featured: false,
      contractSourceNote: "Refer to official Stargate documentation for verified router addresses.",
      auditLinks: null,
      contracts: [],
    },
    {
      name: "Off The Grid (GUNZ)",
      slug: "off-the-grid-gunz",
      logoUrl: "/logos/gunz.jpg",
      tagline: "Cyberpunk battle royale shooter built on the GUNZ Avalanche L1.",
      description:
        "Off The Grid is a AAA cyberpunk battle royale game developed by Gunzilla Games, utilizing the custom GUNZ Avalanche L1 for optional on-chain item ownership and marketplace trading.",
      website: "https://gameoffthegrid.com",
      twitterUrl: "https://x.com/playoffthegrid",
      categorySlug: "gaming",
      projectType: "PROJECT",
      status: "ACTIVE",
      verificationStatus: "LISTED",
      featured: false,
      contractSourceNote: "Operates on the GUNZ Avalanche L1; listing covers public project info.",
      auditLinks: null,
      contracts: [],
    },
    {
      name: "The Arena",
      slug: "the-arena",
      logoUrl: "/logos/arena.jpg",
      tagline: "Avalanche-native SocialFi platform connecting creators and communities.",
      description:
        "The Arena is a Web3 social application built on Avalanche C-Chain where creators, researchers, and community members share posts, host discussions, and participate in on-chain creator economies.",
      website: "https://arena.social",
      twitterUrl: "https://x.com/TheArenaApp",
      categorySlug: "socialfi",
      projectType: "PROJECT",
      status: "ACTIVE",
      verificationStatus: "LISTED",
      featured: false,
      contractSourceNote: "Listed community directory entry.",
      auditLinks: null,
      contracts: [],
    },
    {
      name: "Ondo Finance",
      slug: "ondo-finance",
      logoUrl: "/logos/ondo.png",
      tagline: "Institutional-grade tokenized real-world assets and treasuries on Avalanche.",
      description:
        "Ondo Finance brings tokenized U.S. Treasuries and institutional financial products on-chain, with Avalanche C-Chain support for compliant RWA liquidity and DeFi composability.",
      website: "https://ondo.finance",
      documentationUrl: "https://docs.ondo.finance",
      twitterUrl: "https://x.com/OndoFinance",
      categorySlug: "rwa",
      projectType: "PROJECT",
      status: "ACTIVE",
      verificationStatus: "OFFICIAL_LINKS_CHECKED",
      featured: false,
      contractSourceNote: "Official links checked; consult Ondo docs for issuer-verified token addresses.",
      auditLinks: null,
      contracts: [],
    },
  ];

  for (const p of projects) {
    const categoryId = categoryMap.get(p.categorySlug);
    if (!categoryId) continue;

    const project = await prisma.project.upsert({
      where: { slug: p.slug },
      update: {
        name: p.name,
        logoUrl: p.logoUrl,
        tagline: p.tagline,
        description: p.description,
        website: p.website,
        documentationUrl: p.documentationUrl ?? null,
        twitterUrl: p.twitterUrl ?? null,
        githubUrl: p.githubUrl ?? null,
        categoryId,
        projectType: p.projectType,
        status: p.status,
        verificationStatus: p.verificationStatus,
        featured: p.featured,
        contractSourceNote: p.contractSourceNote,
        auditLinks: p.auditLinks,
        lastReviewedAt: REVIEW_DATE,
      },
      create: {
        name: p.name,
        slug: p.slug,
        logoUrl: p.logoUrl,
        tagline: p.tagline,
        description: p.description,
        website: p.website,
        documentationUrl: p.documentationUrl ?? null,
        twitterUrl: p.twitterUrl ?? null,
        githubUrl: p.githubUrl ?? null,
        categoryId,
        projectType: p.projectType,
        status: p.status,
        verificationStatus: p.verificationStatus,
        featured: p.featured,
        contractSourceNote: p.contractSourceNote,
        auditLinks: p.auditLinks,
        lastReviewedAt: REVIEW_DATE,
      },
    });

    await prisma.projectNetwork.upsert({
      where: { projectId_networkId: { projectId: project.id, networkId: mainnetId } },
      update: {},
      create: { projectId: project.id, networkId: mainnetId },
    });

    for (const c of p.contracts) {
      await prisma.contract.upsert({
        where: { networkId_address: { networkId: mainnetId, address: c.address } },
        update: { label: c.label, verificationStatus: c.verificationStatus, sourceUrl: c.sourceUrl },
        create: {
          projectId: project.id,
          networkId: mainnetId,
          label: c.label,
          address: c.address,
          contractType: c.contractType,
          verificationStatus: c.verificationStatus,
          sourceUrl: c.sourceUrl,
        },
      });
    }
  }

  // Verified Avalanche C-Chain Mainnet ERC-20 Tokens
  const tokens = [
    {
      address: "0xB31f66AA3C1e785363f0875A1B74E27b85FD66c7",
      networkId: mainnetId,
      name: "Wrapped AVAX",
      symbol: "WAVAX",
      decimals: 18,
      logoUrl: "/logos/avalanche.png",
      coingeckoId: "wrapped-avax",
      website: "https://www.avax.network",
      isFeatured: true,
    },
    {
      address: "0xB97EF9Ef8734C71904D8002F8b6Bc66Dd9c48a6E",
      networkId: mainnetId,
      name: "USD Coin",
      symbol: "USDC",
      decimals: 6,
      logoUrl: "/logos/usdc.png",
      coingeckoId: "usd-coin",
      website: "https://www.circle.com/usdc",
      isFeatured: true,
    },
    {
      address: "0x9702230A8Ea53601f5cD2dc00fDBc13d4dF4A8c7",
      networkId: mainnetId,
      name: "TetherToken",
      symbol: "USDt",
      decimals: 6,
      logoUrl: "/logos/usdt.png",
      coingeckoId: "tether",
      website: "https://tether.to",
      isFeatured: true,
    },
    {
      address: "0x2b2C81e08f1af8835a78Bb2A90ae924ace0eA4bE",
      networkId: mainnetId,
      name: "Staked AVAX",
      symbol: "sAVAX",
      decimals: 18,
      logoUrl: "/logos/savax.png",
      coingeckoId: "benqi-liquid-staked-avax",
      website: "https://benqi.fi",
      isFeatured: true,
    },
    {
      address: "0x6e84a6216EA6dACC71eE8E6b0a5B7322EEbC0fDd",
      networkId: mainnetId,
      name: "JoeToken",
      symbol: "JOE",
      decimals: 18,
      logoUrl: "/logos/lfj.jpg",
      coingeckoId: "joe",
      website: "https://lfj.gg",
      isFeatured: true,
    },
    {
      address: "0x8729438EB15e2C8B576fCc6AeCdA6A148776C0F5",
      networkId: mainnetId,
      name: "BENQI",
      symbol: "QI",
      decimals: 18,
      logoUrl: "/logos/benqi.jpg",
      coingeckoId: "benqi",
      website: "https://benqi.fi",
      isFeatured: true,
    },
    {
      address: "0x152b9d0FdC40C096757F570A51E494bd4b943E50",
      networkId: mainnetId,
      name: "Bitcoin (Avalanche Bridged)",
      symbol: "BTC.b",
      decimals: 8,
      logoUrl: "/logos/btcb.png",
      coingeckoId: "bitcoin-avalanche-bridged-btc-b",
      website: "https://core.app",
      isFeatured: true,
    },
    {
      address: "0x49D5c2BdFfac6CE2BFdB6640F4F80f226bc10bAB",
      networkId: mainnetId,
      name: "Wrapped Ether",
      symbol: "WETH.e",
      decimals: 18,
      logoUrl: "/logos/weth.png",
      coingeckoId: "weth",
      website: "https://core.app",
      isFeatured: false,
    },
    {
      address: "0x62edc0692BD897D2295872a9FFCac5425011c661",
      networkId: mainnetId,
      name: "GMX",
      symbol: "GMX",
      decimals: 18,
      logoUrl: "/logos/gmx.png",
      coingeckoId: "gmx",
      website: "https://gmx.io",
      isFeatured: false,
    },
  ];

  for (const t of tokens) {
    await prisma.tokenCache.upsert({
      where: { networkId_address: { networkId: t.networkId, address: t.address } },
      update: {
        name: t.name,
        symbol: t.symbol,
        decimals: t.decimals,
        logoUrl: t.logoUrl,
        coingeckoId: t.coingeckoId,
        isFeatured: t.isFeatured,
      },
      create: t,
    });
  }

  // Curated Avalanche C-Chain Mainnet NFT Collections
  const nftCollections = [
    {
      name: "Dokyo",
      slug: "dokyo",
      logoUrl: "/logos/dokyo.svg",
      description:
        "One of the most recognizable community-driven PFP NFT collections launched on Avalanche C-Chain.",
      category: "PFP & Art",
      creatorName: "Dokyo Studio",
      contractAddress: "0x564e6588DAfA2F352431731B75C726386958e3C2",
      networkId: mainnetId,
      totalSupply: 5555,
      website: "https://dokyo.world",
      marketplaceUrl: "https://opensea.io/collection/dokyoworld",
      twitterUrl: "https://x.com/dokyoworld",
      verificationStatus: "LISTED",
      lastReviewedAt: REVIEW_DATE,
    },
    {
      name: "Steady",
      slug: "steady-avalanche",
      logoUrl: "/logos/steady.png",
      description:
        "Digital collectible art collection native to the Avalanche C-Chain NFT community.",
      category: "PFP & Art",
      creatorName: "Steady Community",
      contractAddress: "0x919736B67D94417C8E655A23C27996B37C8A6D4E",
      networkId: mainnetId,
      totalSupply: null,
      website: "https://opensea.io",
      marketplaceUrl: "https://opensea.io",
      twitterUrl: null,
      verificationStatus: "LISTED",
      lastReviewedAt: REVIEW_DATE,
    },
  ];

  for (const col of nftCollections) {
    await prisma.nftCollection.upsert({
      where: { slug: col.slug },
      update: {
        logoUrl: col.logoUrl,
        description: col.description,
        category: col.category,
        lastReviewedAt: REVIEW_DATE,
      },
      create: col,
    });
  }
}
