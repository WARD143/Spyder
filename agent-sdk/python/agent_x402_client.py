import time
import requests
import algosdk
from algosdk.v2client import algod
from algosdk import transaction

class X402AgentClient:
    """
    An autonomous HTTP client wrapper that intercepts HTTP 402 challenges
    and executes Algorand on-chain micro-payments to unlock gated resources.
    """
    def __init__(self, private_key: str, algod_address: str = "https://testnet-api.algonode.cloud", algod_token: str = ""):
        self.private_key = private_key
        self.sender_address = algosdk.account.address_from_private_key(private_key)
        self.algod_client = algod.AlgodClient(algod_token, algod_address)

    def request(self, method: str, url: str, service_id: str, json_data: dict = None, headers: dict = None) -> requests.Response:
        if headers is None:
            headers = {}
        
        # Inject the Target Service ID
        headers["X-Service-ID"] = service_id
        
        # 1. Dispatch initial request
        print(f"[X402 Client]: Dispatching {method} request to target resource...")
        response = requests.request(method, url, json=json_data, headers=headers)
        
        # 2. Check if payment is required
        if response.status_code == 402:
            print("[X402 Client]: Intercepted HTTP 402 Payment Required challenge.")
            
            # Parse requirement headers
            price = int(response.headers.get("X-402-Payment-Price", 0))
            recipient = response.headers.get("X-402-Payment-Address")
            
            if not recipient or price <= 0:
                raise Exception("[X402 Client]: Error - Missing or invalid challenge headers in server response.")
                
            print(f"[X402 Client]: Staging micro-payment transaction: {price} microAlgos to {recipient}")
            
            # 3. Create, sign, and broadcast payment transaction
            tx_id = self._send_payment(recipient, price)
            print(f"[X402 Client]: Payment transaction settled on-chain. TxID: {tx_id}")
            
            # 4. Attach payment proof and retry request
            headers["X-402-TxID"] = tx_id
            print("[X402 Client]: Retrying original request with X-402-TxID proof header...")
            retry_response = requests.request(method, url, json=json_data, headers=headers)
            return retry_response
            
        return response

    def _send_payment(self, recipient: str, amount: int) -> str:
        # Fetch suggested network parameters
        params = self.algod_client.suggested_params()
        
        # Build standard payment transaction
        txn = transaction.PaymentTxn(
            sender=self.sender_address,
            sp=params,
            receiver=recipient,
            amt=amount
        )
        
        # Sign transaction locally using agent's private key
        signed_txn = txn.sign(self.private_key)
        
        # Broadcast transaction to node mempool
        tx_id = self.algod_client.send_transaction(signed_txn)
        
        # Wait for block confirmation
        self._wait_for_confirmation(tx_id)
        return tx_id

    def _wait_for_confirmation(self, tx_id: str, max_rounds: int = 5):
        start_round = self.algod_client.status()["last-round"] + 1
        current_round = start_round
        
        while current_round < start_round + max_rounds:
            try:
                pending_info = self.algod_client.pending_transaction_info(tx_id)
                if pending_info.get("confirmed-round", 0) > 0:
                    return
            except Exception:
                pass
            time.sleep(1)
            current_round += 1
        raise Exception(f"[X402 Client]: Transaction {tx_id} not confirmed within {max_rounds} rounds.")
