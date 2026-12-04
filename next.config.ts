import type {NextConfig} from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  trailingSlash: true,
  images: {
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 60 * 60 * 24 * 30,
    remotePatterns: [
      { protocol: "https", hostname: "i.postimg.cc", pathname: "/TPXvKMJ2/**" },
      { protocol: "https", hostname: "i.ibb.co", pathname: "/svFJ5j31/**" },
      { protocol: "https", hostname: "encrypted-tbn0.gstatic.com", pathname: "/images" },
      { protocol: "https", hostname: "desentupidorapaguemenos.com.br", pathname: "/wp-content/uploads/**" },
      { protocol: "https", hostname: "blog.leroymerlin.com.br", pathname: "/wp-content/uploads/**" },
      { protocol: "https", hostname: "desentupidorasilvaesilva.com.br", pathname: "/wp-content/uploads/**" }
    ]
  },
  async redirects() {
    return [
      {source: "/desentupidora-brooklyn/", destination: "/desentupidora-brooklin/", permanent: true},
      {source: "/desentupidora-jangeira/", destination: "/desentupidora-jandira/", permanent: true}
    ];
  }
};

export default nextConfig;

