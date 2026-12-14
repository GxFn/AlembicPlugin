// 每个目录只配置一次。语言分布、文件解析和实际生成分别沿用原来的样本窗口与阈值。
export type ProjectExpectation = {
  discoverer: string;
  minFiles: number;
  language?: string;
  isMultiLang?: boolean;
  ast?: { minFiles: number; minClasses: number };
  enhancement?: { packs: string[]; hints: string[] };
  bootstrap?: { minClasses: number | null; packs: string[] };
};

export const projects: Record<string, ProjectExpectation> = {
  Alamofire: {
    discoverer: 'spm',
    minFiles: 20,
    language: 'swift',
    isMultiLang: false,
    ast: { minFiles: 5, minClasses: 5 },
    bootstrap: { minClasses: 5, packs: [] },
  },
  iCarousel: {
    discoverer: 'generic',
    minFiles: 5,
    language: 'objectivec',
    isMultiLang: false,
    ast: { minFiles: 2, minClasses: 1 },
  },
  Euclid: { discoverer: 'spm', minFiles: 10 },
  Expression: { discoverer: 'spm', minFiles: 5, language: 'swift', isMultiLang: true },
  VectorMath: { discoverer: 'spm', minFiles: 2 },
  layout: { discoverer: 'generic', minFiles: 10 },
  RetroRampage: { discoverer: 'generic', minFiles: 5 },
  Consumer: { discoverer: 'spm', minFiles: 2 },
  SwiftFormat: { discoverer: 'spm', minFiles: 50, language: 'swift', isMultiLang: false },
  flask: {
    discoverer: 'python',
    minFiles: 20,
    language: 'python',
    isMultiLang: false,
    ast: { minFiles: 5, minClasses: 2 },
  },
  fastapi: {
    discoverer: 'python',
    minFiles: 50,
    language: 'python',
    isMultiLang: false,
    enhancement: { packs: ['fastapi'], hints: ['fastapi'] },
    bootstrap: { minClasses: 10, packs: [] },
  },
  'django-website': {
    discoverer: 'python',
    minFiles: 10,
    language: 'python',
    enhancement: { packs: ['django'], hints: ['django'] },
  },
  'spring-petclinic': {
    discoverer: 'jvm',
    minFiles: 5,
    language: 'java',
    isMultiLang: false,
    ast: { minFiles: 3, minClasses: 5 },
    enhancement: { packs: ['spring'], hints: ['spring'] },
    bootstrap: { minClasses: 5, packs: ['spring'] },
  },
  Pokedex: {
    discoverer: 'jvm',
    minFiles: 5,
    language: 'kotlin',
    isMultiLang: false,
    ast: { minFiles: 3, minClasses: 3 },
    enhancement: { packs: ['android'], hints: ['android'] },
    bootstrap: { minClasses: 3, packs: ['android'] },
  },
  gin: {
    discoverer: 'go',
    minFiles: 2,
    language: 'go',
    isMultiLang: false,
    ast: { minFiles: 5, minClasses: 5 },
    enhancement: { packs: ['go-web'], hints: ['gin'] },
    bootstrap: { minClasses: 5, packs: ['go-web'] },
  },
  axum: {
    discoverer: 'rust',
    minFiles: 20,
    language: 'rust',
    isMultiLang: false,
    ast: { minFiles: 5, minClasses: 1 },
  },
  nest: {
    discoverer: 'node',
    minFiles: 50,
    language: 'typescript',
    isMultiLang: false,
    ast: { minFiles: 20, minClasses: 10 },
    enhancement: { packs: ['node-server'], hints: ['nestjs', 'node-server'] },
    bootstrap: { minClasses: 10, packs: ['node-server'] },
  },
  todomvc: {
    discoverer: 'node',
    minFiles: 50,
    language: 'javascript',
    isMultiLang: false,
    ast: { minFiles: 5, minClasses: 0 },
  },
  'vue-element-admin': {
    discoverer: 'node',
    minFiles: 30,
    language: 'javascript',
    isMultiLang: false,
    enhancement: { packs: ['vue'], hints: ['vue'] },
    bootstrap: { minClasses: 0, packs: ['vue'] },
  },
  discourse: {
    discoverer: 'generic',
    minFiles: 100,
    language: 'ruby',
    isMultiLang: false,
    bootstrap: { minClasses: null, packs: [] },
  },
};
