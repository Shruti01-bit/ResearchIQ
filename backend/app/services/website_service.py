
import requests
import socket
import ipaddress

from urllib.parse import urlparse
from bs4 import BeautifulSoup
from fastapi import HTTPException


def validate_website_url(url: str):

    parsed_url = urlparse(url)

    if parsed_url.scheme not in ("http", "https"):
        raise HTTPException(
            status_code=400,
            detail="Only HTTP and HTTPS URLs are allowed"
        )

    hostname = parsed_url.hostname

    if not hostname:
        raise HTTPException(
            status_code=400,
            detail="Invalid website URL"
        )

    try:
        addresses = socket.getaddrinfo(
            hostname,
            None,
            type=socket.SOCK_STREAM
        )

        # Reject private, local and reserved IP addresses
        for address in addresses:
            ip = ipaddress.ip_address(address[4][0])

            if not ip.is_global:
                raise HTTPException(
                    status_code=400,
                    detail="Access to private or internal addresses is not allowed"
                )

    except socket.gaierror:
        raise HTTPException(
            status_code=400,
            detail="Unable to resolve website address"
        )


def extract_website_text(url: str):

    validate_website_url(url)

    try:
        headers = {
            "User-Agent": "Mozilla/5.0"
        }

        response = requests.get(
            url,
            headers=headers,
            timeout=15,
            allow_redirects=False
        )

        response.raise_for_status()

        soup = BeautifulSoup(
            response.text,
            "html.parser"
        )

        # Remove unnecessary HTML elements
        for element in soup([
            "script",
            "style",
            "nav",
            "footer",
            "header",
            "noscript"
        ]):
            element.decompose()

        # Extract readable text
        text = soup.get_text(
            separator=" ",
            strip=True
        )

        if not text:
            raise HTTPException(
                status_code=422,
                detail="No readable content found on website"
            )

        return text

    except requests.RequestException:
        raise HTTPException(
            status_code=400,
            detail="Unable to access this website"
        )
