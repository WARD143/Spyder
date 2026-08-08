import sys
import os
import algosdk
from agent_x402_client import X402AgentClient

def main():
    print("=" * 60)
    print("      Aether x402 Agentic Micropayment Simulation")
    print("=" * 60)

    # 1. Generate or load a temporary test wallet
    # In a production environment, this private key is loaded from secure environment secrets
    private_key, address = algosdk.account.generate_account()
    
    print(f"[Setup]: Generated Temporary Agent Wallet on Algorand Testnet:")
    print(f"  - Address: {address}")
    print(f"  - Private Key: {private_key[:10]}...[HIDDEN]")
    print(f"\n[Required Step]: To run this simulation against a live testnet endpoint,")
    print(f"  please fund this address with Testnet ALGO using the dispenser:")
    print(f"  --> https://bank.testnet.algorand.network/")
    print("-" * 60)

    # 2. Configure endpoints
    # - Local backend address
    api_endpoint = "http://localhost:5000/api/demo/process-job"
    # - Service ID registered in the catalog
    target_service_id = "text-analyzer"

    print(f"[Simulated AI Task]: AI Agent needs to execute data processing job.")
    print(f"  - Target Endpoint: {api_endpoint}")
    print(f"  - Target Service: {target_service_id}")
    print(f"  - Input Data: 'Synthesize data logs for flight telemetry.'")

    # 3. Instantiate the x402 Agent Client
    # Uses Algonode's free public Testnet API endpoint by default
    client = X402AgentClient(private_key=private_key)

    # 4. Execute Gated Request
    # The SDK request method will automatically:
    # - Send initial call to endpoint
    # - Intercept the HTTP 402 Payment Required response
    # - Read the receiver address and price from challenge headers
    # - Construct, sign, and broadcast the transaction on Algorand
    # - Wait for block confirmation (typically ~3.3 seconds)
    # - Retry original call appending the X-402-TxID payment proof header
    try:
      payload = {"data": "Synthesize data logs for flight telemetry."}
      
      print("\n[Client Loop]: Starting autonomous execution call...")
      # Note: This will halt/fail if the account has 0 ALGO, which is correct and proves payment gatekeeper integrity
      response = client.request(
          method="POST",
          url=api_endpoint,
          service_id=target_service_id,
          json_data=payload
      )

      print("\n" + "=" * 60)
      print(f"Response Status Code: {response.status_code}")
      print("Response Body:")
      print(response.json())
      print("=" * 60)
      
    except Exception as e:
      print("\n" + "!" * 60)
      print(f"Execution failed: {e}")
      print("Note: This failure is expected if the temporary wallet above has not been funded with test ALGO.")
      print("!" * 60)

if __name__ == "__main__":
    main()
