declare module '*.css' {
  const content: string
  export default content
}

interface Window {
  vortexQ8: import('../../preload').VortexQ8Api
}
