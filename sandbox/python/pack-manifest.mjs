// Файл фиксирует точный набор публичных байтов для Python Foundation.
export default {
  "name": "pyodide",
  "version": "0.27.7",
  "pythonVersion": "3.12.7",
  "source": "https://registry.npmjs.org/pyodide/-/pyodide-0.27.7.tgz",
  "integrity": "sha512-RUSVJlhQdfWfgO9hVHCiXoG+nVZQRS5D9FzgpLJ/VcgGBLSAKoPL8kTiOikxbHQm1kRISeWUBdulEgO26qpSRA==",
  "assets": [
    {
      "name": "glue",
      "upstream": "pyodide.asm.js",
      "file": "glue.bin",
      "encoding": "gzip",
      "bytes": 236709,
      "sha256": "072afc8e8285d88fe5cc124a119e07d2dfee79d646f8723dc0f08dd7ebc8e413",
      "rawBytes": 1255688,
      "rawSha256": "6b4c90de5b7172873f04f21884d0e9d2274e305fe32116558fe3e4fbe3618d51"
    },
    {
      "name": "loader",
      "upstream": "pyodide.js",
      "file": "loader.bin",
      "encoding": "gzip",
      "bytes": 6006,
      "sha256": "8bd14676c9889782dbbd441517c68a9404e765a24381f1cce931288c660930e9",
      "rawBytes": 14913,
      "rawSha256": "b4cb23a53aba19c221659b9fb40a2f18281d685691dc06647fb0afd0681baf98"
    },
    {
      "name": "wasm",
      "upstream": "pyodide.asm.wasm",
      "file": "wasm.bin",
      "chunks": [
        {"file":"wasm-0.bin","bytes":1614510,"sha256":"c7c81a98f822a4fed7d3cc9748d9130902e4056f02d50bda15ca8328b2540c27"},
        {"file":"wasm-1.bin","bytes":1614510,"sha256":"af8753f7bf337faf4ee7399feac0081abfd337e51522980f521a31641d272723"}
      ],
      "encoding": "gzip",
      "bytes": 3229020,
      "sha256": "27071b271545df0b41714c68129de66309d08f6275a43264804d22e74966edef",
      "rawBytes": 10105545,
      "rawSha256": "a50dd1843f805a0b7c45b61037ee0d7b26dfe85efe0e18ef95a34ad24e401f5f"
    },
    {
      "name": "stdlib",
      "upstream": "python_stdlib.zip",
      "file": "stdlib.bin",
      "encoding": "identity",
      "bytes": 2360737,
      "sha256": "16611534726e5d8ac2bd8f926410b2dcb8d6f49aa24913463533b457a2115c16",
      "rawBytes": 2360737,
      "rawSha256": "16611534726e5d8ac2bd8f926410b2dcb8d6f49aa24913463533b457a2115c16"
    },
    {
      "name": "lock",
      "upstream": "pyodide-lock.json",
      "file": "lock.bin",
      "encoding": "gzip",
      "bytes": 24980,
      "sha256": "ccf59fdb90f29876b59b19119b4923f7e8052696e737a8bb01fdce8bb27c7c2d",
      "rawBytes": 112205,
      "rawSha256": "9c45b916001a750f4102fc287494f3eab215909c7535c626a20db80fd6333e2c"
    }
  ]
};
