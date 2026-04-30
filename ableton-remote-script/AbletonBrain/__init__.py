from .server import AbletonBrainServer


def create_instance(c_instance):
    return AbletonBrainServer(c_instance)
