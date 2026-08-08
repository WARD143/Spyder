from algopy import ARC4Contract, BoxMap, GlobalState, Account, Txn, Global, UInt64, gtxn, itxn, arc4

class ServiceInfo(arc4.Struct):
    provider: arc4.Address
    price: arc4.UInt64
    metadata_uri: arc4.String
    stake_amount: arc4.UInt64
    is_active: arc4.Bool

class ServiceRegistry(ARC4Contract):
    def __init__(self) -> None:
        self.admin = GlobalState(Account, key="admin")
        self.services = BoxMap(arc4.String, ServiceInfo)

    @arc4.abimethod(create="require")
    def create(self) -> None:
        # Sets the admin to the creator of the contract
        self.admin.value = Txn.sender

    @arc4.abimethod
    def register_service(
        self,
        service_id: arc4.String,
        price: arc4.UInt64,
        metadata_uri: arc4.String,
        payment: gtxn.PaymentTransaction
    ) -> None:
        # Assert service does not already exist
        _, exists = self.services.maybe(service_id)
        assert not exists, "Service already registered"
        
        # Verify payment transaction
        assert payment.receiver == Global.current_application_address, "Staking payment must go to contract"
        assert payment.sender == Txn.sender, "Payment sender must match caller"
        assert payment.amount >= UInt64(10_000_000), "Staking amount must be at least 10 ALGO"

        # Create service info struct
        service_info = ServiceInfo(
            provider=arc4.Address(Txn.sender.bytes),
            price=price,
            metadata_uri=metadata_uri,
            stake_amount=arc4.UInt64(payment.amount),
            is_active=arc4.Bool(True)
        )
        
        # Store in BoxMap
        self.services[service_id] = service_info

    @arc4.abimethod
    def update_service(
        self,
        service_id: arc4.String,
        price: arc4.UInt64,
        metadata_uri: arc4.String
    ) -> None:
        # Check if service exists
        existing_service, exists = self.services.maybe(service_id)
        assert exists, "Service not found"
        
        # Verify sender is the provider
        assert Txn.sender.bytes == existing_service.provider.bytes, "Only the service provider can update"

        # Construct new service info (provider and stake remain same)
        new_service = ServiceInfo(
            provider=existing_service.provider,
            price=price,
            metadata_uri=metadata_uri,
            stake_amount=existing_service.stake_amount,
            is_active=existing_service.is_active
        )
        
        # Overwrite in BoxMap
        self.services[service_id] = new_service

    @arc4.abimethod
    def deregister_service(self, service_id: arc4.String) -> None:
        # Check if service exists
        existing_service, exists = self.services.maybe(service_id)
        assert exists, "Service not found"
        
        # Verify sender is the provider
        assert Txn.sender.bytes == existing_service.provider.bytes, "Only the service provider can deregister"

        # Send staked amount back to provider via inner transaction
        stake_val = existing_service.stake_amount.native
        provider_acct = Txn.sender
        
        itxn.Payment(
            amount=stake_val,
            receiver=provider_acct,
            fee=UInt64(0)
        ).submit()

        # Delete the box entry from BoxMap
        del self.services[service_id]

    @arc4.abimethod
    def slash_service(self, service_id: arc4.String) -> None:
        # Verify sender is admin
        assert Txn.sender == self.admin.value, "Only admin can slash"
        
        # Check if service exists
        existing_service, exists = self.services.maybe(service_id)
        assert exists, "Service not found"
        
        # Send staked amount to admin address via inner transaction
        stake_val = existing_service.stake_amount.native
        admin_acct = self.admin.value
        
        itxn.Payment(
            amount=stake_val,
            receiver=admin_acct,
            fee=UInt64(0)
        ).submit()

        # Delete the box entry from BoxMap
        del self.services[service_id]
