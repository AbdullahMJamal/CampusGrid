import asyncio
from typing import Protocol


class ProviderResult(dict):
    pass


class NetworkProvider(Protocol):
    mode: str

    async def authenticate_device(self, mac: str, user_active: bool, approved: bool) -> ProviderResult: ...
    async def approve_access(self, mac: str) -> ProviderResult: ...
    async def activate_session(self, mac: str, policy_name: str) -> ProviderResult: ...
    async def terminate_session(self, mac: str) -> ProviderResult: ...
    async def assign_policy(self, mac: str, policy_name: str) -> ProviderResult: ...


class MockNetworkProvider:
    mode = "mock"

    async def authenticate_device(self, mac: str, user_active: bool, approved: bool) -> ProviderResult:
        await asyncio.sleep(0.05)
        if not user_active:
            return ProviderResult(ok=False, provider="mock", operation="authenticate", message="University identity required.", device_mac=mac, physical_change=False)
        if not approved:
            return ProviderResult(ok=False, provider="mock", operation="authenticate", message="Device not approved for lab VLAN.", device_mac=mac, physical_change=False)
        return ProviderResult(ok=True, provider="mock", operation="authenticate", message="Mock authenticator accepted identity binding. FreeRADIUS was not contacted.", device_mac=mac, physical_change=False)

    async def approve_access(self, mac: str) -> ProviderResult:
        await asyncio.sleep(0.05)
        return ProviderResult(ok=True, provider="mock", operation="approve", message="Approval recorded in demo registry. No AP/VLAN/RADIUS change.", device_mac=mac, physical_change=False)

    async def activate_session(self, mac: str, policy_name: str) -> ProviderResult:
        await asyncio.sleep(0.05)
        return ProviderResult(ok=True, provider="mock", operation="activate", message=f"Simulated session started with {policy_name}. OpenWrt not configured.", device_mac=mac, physical_change=False)

    async def terminate_session(self, mac: str) -> ProviderResult:
        await asyncio.sleep(0.05)
        return ProviderResult(ok=True, provider="mock", operation="terminate", message="Simulated session ended. No physical radio change.", device_mac=mac, physical_change=False)

    async def assign_policy(self, mac: str, policy_name: str) -> ProviderResult:
        await asyncio.sleep(0.05)
        return ProviderResult(ok=True, provider="mock", operation="assign_policy", message=f"Simulated policy set to {policy_name}.", device_mac=mac, physical_change=False)


class LiveNetworkProvider:
    mode = "live"

    async def authenticate_device(self, mac: str, user_active: bool, approved: bool) -> ProviderResult:
        return ProviderResult(ok=False, provider="live", operation="authenticate", message="LiveNetworkProvider has no FreeRADIUS target.", device_mac=mac, physical_change=False)

    async def approve_access(self, mac: str) -> ProviderResult:
        return ProviderResult(ok=False, provider="live", operation="approve", message="LiveNetworkProvider refused: no controller credentials.", device_mac=mac, physical_change=False)

    async def activate_session(self, mac: str, policy_name: str) -> ProviderResult:
        return ProviderResult(ok=False, provider="live", operation="activate", message="LiveNetworkProvider refused: OpenWrt/RADIUS not configured.", device_mac=mac, physical_change=False)

    async def terminate_session(self, mac: str) -> ProviderResult:
        return ProviderResult(ok=False, provider="live", operation="terminate", message="LiveNetworkProvider refused: no live controller.", device_mac=mac, physical_change=False)

    async def assign_policy(self, mac: str, policy_name: str) -> ProviderResult:
        return ProviderResult(ok=False, provider="live", operation="assign_policy", message="LiveNetworkProvider refused: no network controller.", device_mac=mac, physical_change=False)


def get_provider(mode: str) -> MockNetworkProvider | LiveNetworkProvider:
    return LiveNetworkProvider() if mode == "live" else MockNetworkProvider()
