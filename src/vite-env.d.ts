interface IkemenAndroidBridge {
  startMatch(payloadJson: string): void;
  stopMatch(): void;
  pauseMatch(): void;
  pickMugenFolder(): void;
  pickMugenZip(): void;
  sendTouchState(bitmask: number, axisX: number, axisY: number): void;
  saveTouchConfig(touchJson: string): void;
  saveEngineConfigIni(iniText: string): void;
  forceTrimMemory(): string;
  getDeviceMemoryJson(): string;
  getImportedCatalogJson(): string;
}

declare global {
  interface Window {
    IkemenBridge?: IkemenAndroidBridge;
    __onIkemenMatchEnded?: (summaryJson: string) => void;
    __onSafImportComplete?: (resultJson: string) => void;
  }
}

export {};
