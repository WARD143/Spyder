import algosdk from 'algosdk';

export class X402AgentClient {
  private secretKey: Uint8Array;
  private senderAddress: string;
  private algodClient: algosdk.Algodv2;

  /**
   * @param secretKey 64-byte private key containing the seed and public key
   * @param algodAddress Algorand node URL
   * @param algodToken Algorand node auth token
   * @param algodPort Algorand node port
   */
  constructor(secretKey: Uint8Array, algodAddress = 'https://testnet-api.algonode.cloud', algodToken = '', algodPort = '') {
    this.secretKey = secretKey;
    // Derive address from secret key using mnemonic bridge
    const mnemonic = algosdk.secretKeyToMnemonic(secretKey);
    const account = algosdk.mnemonicToSecretKey(mnemonic);
    this.senderAddress = account.addr;
    this.algodClient = new algosdk.Algodv2(algodToken, algodAddress, algodPort);
  }

  /**
   * Executes an HTTP request, automatically intercepting 402 errors to sign on-chain payments
   */
  async request(url: string, serviceId: string, options: RequestInit = {}): Promise<Response> {
    const headers = new Headers(options.headers || {});
    headers.set('X-Service-ID', serviceId);
    headers.set('Content-Type', 'application/json');

    const requestOptions = {
      ...options,
      headers
    };

    // 1. Initial attempt
    console.log(`[X402 TS Client]: Dispatching request to ${url}...`);
    let response = await fetch(url, requestOptions);

    // 2. Intercept HTTP 402 Challenge
    if (response.status === 402) {
      console.log('[X402 TS Client]: Intercepted HTTP 402 Payment Required challenge.');

      const price = parseInt(response.headers.get('X-402-Payment-Price') || '0');
      const recipient = response.headers.get('X-402-Payment-Address');

      if (!recipient || price <= 0) {
        throw new Error('[X402 TS Client]: Error - Missing or invalid challenge headers in server response.');
      }

      console.log(`[X402 TS Client]: Staging micro-payment transaction: ${price} microAlgos to ${recipient}`);

      // 3. Create, sign, and broadcast payment transaction
      const txId = await this.sendPayment(recipient, price);
      console.log(`[X402 TS Client]: Payment transaction settled on-chain. TxID: ${txId}`);

      // 4. Attach payment proof and retry request
      headers.set('X-402-TxID', txId);
      console.log('[X402 TS Client]: Retrying original request with X-402-TxID proof header...');
      
      const retryOptions = {
        ...options,
        headers
      };
      
      response = await fetch(url, retryOptions);
    }

    return response;
  }

  private async sendPayment(recipient: string, amount: number): Promise<string> {
    const params = await this.algodClient.getTransactionParams().do();
    
    // Build payment transaction
    const txn = algosdk.makePaymentTxnWithSuggestedParamsFromObject({
      from: this.senderAddress,
      to: recipient,
      amount: amount,
      suggestedParams: params
    });

    // Sign transaction locally using agent's private key
    const signedTxn = txn.signTxn(this.secretKey);
    
    // Broadcast transaction
    const { txId } = await this.algodClient.sendRawTransaction(signedTxn).do();

    // Wait for block confirmation
    await this.waitForConfirmation(txId);
    return txId;
  }

  private async waitForConfirmation(txId: string, maxRounds = 5): Promise<void> {
    const status = await this.algodClient.status().do();
    const startRound = status['last-round'] + 1;
    let currentRound = startRound;

    while (currentRound < startRound + maxRounds) {
      try {
        const pendingInfo = await this.algodClient.pendingTransactionInformation(txId).do();
        if (pendingInfo['confirmed-round'] && pendingInfo['confirmed-round'] > 0) {
          return;
        }
      } catch (err) {
        // Ignore node query errors and retry
      }
      await new Promise((resolve) => setTimeout(resolve, 1000));
      currentRound++;
    }
    throw new Error(`[X402 TS Client]: Transaction ${txId} not confirmed within ${maxRounds} rounds.`);
  }
}
