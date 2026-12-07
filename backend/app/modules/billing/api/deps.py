from typing import Annotated

from fastapi import Depends, Request

from app.modules.billing.service.w1do import W1doGateway


def get_gateway(request: Request) -> W1doGateway:
    gateway: W1doGateway = request.app.state.payments_gateway
    return gateway


GatewayDep = Annotated[W1doGateway, Depends(get_gateway)]
