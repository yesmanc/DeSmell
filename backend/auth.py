from jwt import decode, encode
from os import getenv
import datetime

<<<<<<< HEAD

=======
>>>>>>> 9c61bd4 (feat(tests): update mocker)
SECRET = getenv('SECRET_KEY')
ALGORITHM = 'HS256'

def get_payload(token):
    if SECRET is not None:
        return decode(token, SECRET, ALGORITHM)
    else:
        raise Exception("Sorry, the payload can't be accessed")

def make_token(payload: dict):
    payload['exp'] = datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(hours=1)
    if SECRET is not None: 
        return encode(payload, SECRET, ALGORITHM)
    else:
        raise Exception("Sorry, the token can't be created")
